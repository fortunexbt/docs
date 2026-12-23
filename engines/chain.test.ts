import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { bitsChanged, build, edit, extendsHead, hashEntry, head, relink, verify, zero } from './chain.ts'
import { hex, sha256 } from './sha256.ts'

const entries = [120, 45, 300, 8, 77, 1200].map((amount, i) => ({ seq: i + 1, text: `entry ${i + 1}`, amount }))

test('sha256 agrees with the platform at every length across two blocks', () => {
  for (let n = 0; n < 200; n++) {
    const m = Uint8Array.from({ length: n }, (_, i) => (i * 31 + n) & 255)
    assert.equal(hex(sha256(m)), createHash('sha256').update(m).digest('hex'))
  }
  assert.equal(hex(sha256(new TextEncoder().encode('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

test('an honest chain verifies', () => assert.equal(verify(build(entries)), null))

test('an edit is caught at the edited entry', () => {
  for (let i = 0; i < entries.length; i++) assert.deepEqual(verify(edit(build(entries), i, { amount: 9 })), { at: i, why: 'contents' })
})

test('dropping an entry from the middle is caught', () => {
  const chain = build(entries)
  assert.ok(verify(chain.filter((_, i) => i !== 2)))
})

test('relinking after an edit passes the chain and fails the published head', () => {
  const chain = build(entries)
  const forged = relink(edit(chain, 2, { amount: 9 }), 2)
  assert.equal(verify(forged), null)
  assert.equal(extendsHead(forged, head(chain)), false)
  // A head taken before the forged entry says nothing about it.
  assert.equal(extendsHead(forged, head(chain.slice(0, 2))), true)
})

test('cutting the tail passes the chain and fails the published head', () => {
  const chain = build(entries)
  assert.equal(verify(chain.slice(0, 4)), null)
  assert.equal(extendsHead(chain.slice(0, 4), head(chain)), false)
})

test('an honest extension still contains the old head', () => {
  const chain = build(entries)
  assert.equal(extendsHead(chain, head(chain.slice(0, 3))), true)
})

test('one changed digit moves about half of the output bits', () => {
  let total = 0
  const n = 400
  for (let i = 0; i < n; i++) total += bitsChanged(hashEntry({ seq: 1, text: 'x', amount: i }, zero), hashEntry({ seq: 1, text: 'x', amount: i + 1 }, zero)).filter(Boolean).length
  assert.ok(Math.abs(total / n - 128) < 2, `${total / n}`)
})
