import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mean, normal, rng } from './rng.ts'
import { best, cutoff, expectedMax, falseAlarm, luck, pValue, sharpe, universe } from './trials.ts'

test('the cutoff matches the published Archon verifier at 51 and 52 trials', () => {
  assert.equal(cutoff(51).toPrecision(6), '0.00100525')
  assert.equal(cutoff(52).toPrecision(6), '0.000985923')
  assert.ok(Math.abs(falseAlarm(1) - 0.05) < 1e-12)
})

test('the expected maximum agrees with brute simulation', () => {
  for (const n of [10, 100, 1000]) {
    const u = rng(n)
    const found = mean(
      Array.from({ length: 2000 }, () => {
        let top = -9
        for (let i = 0; i < n; i++) top = Math.max(top, normal(u))
        return top
      }),
    )
    assert.ok(Math.abs(found - expectedMax(n)) < 0.06, `${n}: ${found} against ${expectedMax(n)}`)
  }
})

test('the best of many worthless strategies looks good until it meets new prices', () => {
  const seen: number[] = []
  const unseen: number[] = []
  for (let seed = 0; seed < 16; seed++) {
    const b = best(universe(300, 504, 252, {}, seed), 300)
    seen.push(b.seen)
    unseen.push(b.unseen)
  }
  assert.ok(Math.abs(mean(seen) - luck(300, 252)) < 0.2, `${mean(seen)} against ${luck(300, 252)}`)
  assert.ok(Math.abs(mean(unseen)) < 0.6, `${mean(unseen)}`)
})

test('the family-wide false alarm rate is 5% with the cutoff and far higher without it', () => {
  let plain = 0
  let strict = 0
  const tries = 200
  for (let seed = 0; seed < tries; seed++) {
    const p = universe(20, 253, 252, {}, seed + 1000).seen.map((s) => pValue(s, 252))
    if (Math.min(...p) < 0.05) plain++
    if (Math.min(...p) < cutoff(20)) strict++
  }
  assert.ok(Math.abs(plain / tries - falseAlarm(20)) < 0.08, `${plain / tries}`)
  assert.ok(strict / tries < 0.09, `${strict / tries}`)
})

test('a real edge survives', () => {
  const u = universe(200, 252 * 9, 252 * 8, { 120: 2.2 }, 3)
  const b = best(u, 200)
  assert.equal(b.index, 120)
  assert.ok(pValue(b.seen, 252 * 8) < cutoff(200))
  assert.ok(sharpe(u.series[120]!) > 1)
})
