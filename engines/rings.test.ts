import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assignmentBound, clear, expected, type Market, market, rings, topTradingCycles } from './rings.ts'
import { rng } from './rng.ts'

/** Every way to choose disjoint rings, the slow and obvious way. */
function brute(m: Market, longest: number, worth = (k: number) => k): number {
  const all = rings(m, longest)
  const go = (from: number, used: Set<number>): number => {
    let top = 0
    for (let i = from; i < all.length; i++) if (all[i]!.every((t) => !used.has(t))) top = Math.max(top, worth(all[i]!.length) + go(i + 1, new Set([...used, ...all[i]!])))
    return top
  }
  return go(0, new Set())
}

test('three traders who can only trade in a ring', () => {
  const m = { wants: [[1], [2], [0]] }
  assert.equal(clear(m, 2).worth, 0)
  assert.deepEqual(clear(m, 3).rings, [[0, 1, 2]])
})

test('the exact clearing matches brute force for every length limit', () => {
  for (let seed = 0; seed < 60; seed++) {
    const m = market(7, 0.24, seed)
    for (const longest of [2, 3, 4, 7]) {
      const c = clear(m, longest)
      assert.equal(c.worth, brute(m, longest), `seed ${seed}, limit ${longest}`)
      const used = c.rings.flat()
      assert.equal(new Set(used).size, used.length)
      for (const r of c.rings) for (const [i, t] of r.entries()) assert.ok(m.wants[t]!.includes(r[(i + 1) % r.length]!))
    }
    assert.equal(clear(m, 7, expected(0.2)).worth.toFixed(9), brute(m, 7, expected(0.2)).toFixed(9))
  }
})

test('with no limit it matches the assignment problem', () => {
  for (let seed = 0; seed < 80; seed++) {
    const m = market(10, 0.18, seed + 500)
    assert.equal(clear(m, 10).worth, assignmentBound(m), `seed ${seed}`)
  }
})

test('longer rings never serve fewer traders', () => {
  for (let seed = 0; seed < 40; seed++) {
    const m = market(9, 0.2, seed)
    let before = 0
    for (let k = 2; k <= 9; k++) {
      const now = clear(m, k).worth
      assert.ok(now >= before)
      before = now
    }
  }
})

test('no group could leave top trading cycles and do better among themselves', () => {
  for (let seed = 0; seed < 50; seed++) {
    const u = rng(seed)
    const n = 5
    const prefers = Array.from({ length: n }, () =>
      [0, 1, 2, 3, 4]
        .map((j) => [u(), j] as const)
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]),
    )
    const gets = topTradingCycles(prefers)
    assert.deepEqual([...gets].sort(), [0, 1, 2, 3, 4])
    const rank = (i: number, lot: number) => prefers[i]!.indexOf(lot)
    for (let group = 1; group < 1 << n; group++) {
      const members = [0, 1, 2, 3, 4].filter((i) => group & (1 << i))
      const share = (left: number[], i = 0, better = false): boolean => {
        if (i === members.length) return better
        const me = members[i]!
        return left.some(
          (lot) =>
            rank(me, lot) <= rank(me, gets[me]!) &&
            share(
              left.filter((x) => x !== lot),
              i + 1,
              better || rank(me, lot) < rank(me, gets[me]!),
            ),
        )
      }
      assert.equal(share(members), false)
    }
  }
})
