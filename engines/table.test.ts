import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { add, coincidence, parseCsv, read, same, subtotals, suspects, write } from './table.ts'

const tables = JSON.parse(readFileSync(new URL('../data/vendor/tables.json', import.meta.url), 'utf8')) as { id: string; rows: string[][] }[]
const table = (id: string) => {
  const [head, ...body] = tables.find((t) => t.id === id)!.rows
  return { head: head!, body, column: (name: string) => head!.indexOf(name) }
}

test('decimals are exact and odd spellings are refused', () => {
  assert.equal(write(add([read('0.1')!, read('0.2')!])), '0.3')
  assert.equal(write(add([read('9,007,199,254,740,993')!, read('0')!])), '9,007,199,254,740,993')
  assert.equal(write(add([read('-1.50')!, read('1')!])), '-0.50')
  assert.ok(same(read('3.0')!, read('3')!))
  for (const odd of ['18,1', '1,80', '', 'n/a', '£5', '1e3', '--5']) assert.equal(read(odd), null, odd)
})

test('quoted cells keep their commas and line breaks', () => {
  assert.deepEqual(parseCsv('a,"b,c"\n"d\ne","say ""hi"""\n'), [
    ['a', 'b,c'],
    ['d\ne', 'say "hi"'],
  ])
})

test('the Bolivian senators: labelled, exact, and doubled by a plain sum', () => {
  const t = table('204_246')
  const c = t.column('Senators')
  assert.deepEqual(suspects(t.body, c), [{ row: 9, evidence: ['label', 'sum'] }])
  assert.equal(write(add(t.body.map((r) => read(r[c]!)!))), '72')
  assert.equal(write(add(t.body.slice(0, -1).map((r) => read(r[c]!)!))), '36')
})

test('a career row has no label, so only the arithmetic finds it', () => {
  const t = table('204_957')
  assert.deepEqual(suspects(t.body, t.column('Games')), [{ row: 9, evidence: ['sum'] }])
  // Interceptions are all zero, so in that column nothing gives the row away.
  assert.deepEqual(suspects(t.body, t.column('Interceptions')), [])
})

test('a published total that is wrong is found by its label alone', () => {
  const t = table('204_223')
  assert.deepEqual(suspects(t.body, t.column('Previous council')), [{ row: 8, evidence: ['label'] }])
  assert.deepEqual(suspects(t.body, t.column('New council')), [{ row: 8, evidence: ['label', 'sum'] }])
})

test('nested subtotals fold into a tree', () => {
  const v = [3, 4, 7, 10, 5, 15, 22].map((n) => read(String(n))!)
  assert.deepEqual(subtotals(v), [
    { row: 2, parts: [0, 1] },
    { row: 5, parts: [3, 4] },
    { row: 6, parts: [2, 5] },
  ])
})

test('the chance of a lucky total matches counting every possible column', () => {
  for (const [rows, max] of [
    [4, 5],
    [5, 4],
    [6, 3],
  ] as const) {
    let hits = 0
    const all = (max + 1) ** rows
    for (let n = 0; n < all; n++) {
      const xs = Array.from({ length: rows }, (_, i) => Math.floor(n / (max + 1) ** i) % (max + 1))
      if (xs.filter(Boolean).length >= 4 && Math.max(...xs) * 2 === xs.reduce((a, b) => a + b)) hits++
    }
    assert.ok(Math.abs(coincidence(rows, max) - hits / all) < 1e-12, `${rows} rows up to ${max}`)
  }
  assert.ok(coincidence(4, 500) < coincidence(4, 5) / 10)
})
