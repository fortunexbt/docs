/** Clearing trades nobody can settle in pairs: rings of traders, each passing one lot to the next. */

import { rng } from './rng.ts'

/** `wants[i]` lists the traders whose lot i would accept in exchange for its own. */
export type Market = { wants: number[][] }
/** A ring [a, b, c] means a receives b's lot, b receives c's and c receives a's. */
export type Ring = number[]

/** Every ring of at most `longest` traders, each written once, starting from its lowest number. */
export function rings(m: Market, longest: number): Ring[] {
  const out: Ring[] = []
  const walk = (first: number, path: number[]) => {
    for (const next of m.wants[path.at(-1)!]!) {
      if (next === first && path.length > 1) out.push([...path])
      else if (next > first && path.length < longest && !path.includes(next)) walk(first, [...path, next])
    }
  }
  for (let i = 0; i < m.wants.length; i++) walk(i, [i])
  return out
}

export type Clearing = { rings: Ring[]; worth: number }

/**
 * The best set of rings that share no trader, found exactly by dynamic programming over subsets.
 * `worth(k)` is the value of a ring of k traders. The default counts traders served.
 */
export function clear(m: Market, longest: number, worth: (k: number) => number = (k) => k): Clearing {
  const n = m.wants.length
  const starting: { mask: number; ring: Ring; value: number }[][] = Array.from({ length: n }, () => [])
  for (const ring of rings(m, longest)) starting[ring[0]!]!.push({ mask: ring.reduce((a, i) => a | (1 << i), 0), ring, value: worth(ring.length) })
  const full = (1 << n) - 1
  const value = new Float64Array(full + 1)
  const pick: (Ring | null)[] = new Array<Ring | null>(full + 1).fill(null)
  // `free` is the set of traders still available. Its lowest member is either left out or starts a ring.
  for (let free = 1; free <= full; free++) {
    const low = 31 - Math.clz32(free & -free)
    value[free] = value[free & ~(1 << low)]!
    for (const c of starting[low]!)
      if ((c.mask & free) === c.mask) {
        const v = c.value + value[free & ~c.mask]!
        if (v > value[free]! + 1e-12) {
          value[free] = v
          pick[free] = c.ring
        }
      }
  }
  const chosen: Ring[] = []
  for (let free = full; free; ) {
    const ring = pick[free]
    if (ring) {
      chosen.push(ring)
      for (const i of ring) free &= ~(1 << i)
    } else free &= free - 1
  }
  return { rings: chosen, worth: value[full]! }
}

/** Most traders served with no limit on ring length, by the assignment problem. An independent check on `clear`. */
export function assignmentBound(m: Market): number {
  const n = m.wants.length
  // Hungarian method on costs: 0 for a wanted lot, 1 for keeping your own, a large number for anything else.
  const cost = (i: number, j: number) => (m.wants[i]!.includes(j) ? 0 : i === j ? 1 : 1000)
  const u = new Array<number>(n + 1).fill(0)
  const v = new Array<number>(n + 1).fill(0)
  const match = new Array<number>(n + 1).fill(0)
  for (let i = 1; i <= n; i++) {
    match[0] = i
    let j0 = 0
    const least = new Array<number>(n + 1).fill(Infinity)
    const used = new Array<boolean>(n + 1).fill(false)
    const way = new Array<number>(n + 1).fill(0)
    do {
      used[j0] = true
      const i0 = match[j0]!
      let delta = Infinity
      let j1 = 0
      for (let j = 1; j <= n; j++)
        if (!used[j]) {
          const c = cost(i0 - 1, j - 1) - u[i0]! - v[j]!
          if (c < least[j]!) {
            least[j] = c
            way[j] = j0
          }
          if (least[j]! < delta) {
            delta = least[j]!
            j1 = j
          }
        }
      for (let j = 0; j <= n; j++)
        if (used[j]) {
          u[match[j]!]! += delta
          v[j]! -= delta
        } else least[j]! -= delta
      j0 = j1
    } while (match[j0] !== 0)
    do {
      const j1 = way[j0]!
      match[j0] = match[j1]!
      j0 = j1
    } while (j0)
  }
  let served = 0
  for (let j = 1; j <= n; j++) if (match[j] !== j) served++
  return served
}

/** A random market where each trader would take any other lot with the same probability. */
export function market(traders: number, chance: number, seed: number): Market {
  const u = rng(seed)
  return { wants: Array.from({ length: traders }, (_, i) => Array.from({ length: traders }, (_, j) => j).filter((j) => u() < chance && j !== i)) }
}

/**
 * Top trading cycles (Gale, in Shapley and Scarf 1974). Everyone points at the owner of the best lot left,
 * a ring must exist, it trades and leaves. `prefers[i]` ranks lots, own lot included, best first.
 */
export function topTradingCycles(prefers: readonly number[][]): number[] {
  const gets = new Array<number>(prefers.length).fill(-1)
  let left = new Set(prefers.keys())
  while (left.size) {
    const points = (i: number) => prefers[i]!.find((j) => left.has(j)) ?? i
    let at = left.values().next().value!
    const seen = new Set<number>()
    while (!seen.has(at)) {
      seen.add(at)
      at = points(at)
    }
    const first = at
    const done: number[] = []
    do {
      gets[at] = points(at)
      done.push(at)
      at = points(at)
    } while (at !== first)
    left = new Set([...left].filter((i) => !done.includes(i)))
  }
  return gets
}

/** Expected number of traders who get their lot if each one fails to deliver with probability `fail` and a failure stops its whole ring. */
export const expected =
  (fail: number) =>
  (k: number): number =>
    k * (1 - fail) ** k
