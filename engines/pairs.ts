/** Comparing two things on one machine that keeps changing underneath you. */

import { mean, normal, quantile, rng } from './rng.ts'

export type Arm = 'A' | 'B'
export type Schedule = 'AABB' | 'ABAB' | 'ABBA' | 'ABBABAAB'
export const schedules: readonly Schedule[] = ['AABB', 'ABAB', 'ABBA', 'ABBABAAB']

/** Sixteen runs in the given order. AABB does all of A first, which is what most people do. */
export function order(schedule: Schedule, runs = 16): Arm[] {
  if (schedule === 'AABB') return Array.from({ length: runs }, (_, i) => (i < runs / 2 ? 'A' : 'B'))
  return Array.from({ length: runs }, (_, i) => schedule[i % schedule.length] as Arm)
}

/** What the machine does to every run, whichever arm it is: a slope, a bend and a wobble, in milliseconds. */
export type Drift = { slope: number; bend: number }
export const driftAt = (d: Drift, x: number): number => d.slope * x + d.bend * (4 * x * x - 4 * x)

export type Run = { arm: Arm; x: number; ms: number }

export function measure(arms: readonly Arm[], base: number, effect: number, drift: Drift, noise = 0, seed = 5): Run[] {
  const u = rng(seed)
  return arms.map((arm, i) => {
    const x = i / (arms.length - 1)
    return { arm, x, ms: base + (arm === 'B' ? effect : 0) + driftAt(drift, x) + noise * normal(u) }
  })
}

/** Mean of B minus mean of A. */
export function difference(runs: readonly Run[]): number {
  const of = (arm: Arm) => mean(runs.filter((r) => r.arm === arm).map((r) => r.ms))
  return of('B') - of('A')
}

/** B minus A inside each block of four, which is the unit that gets resampled. */
export const blocks = (runs: readonly Run[], size = 4): number[] =>
  Array.from({ length: Math.floor(runs.length / size) }, (_, i) => difference(runs.slice(i * size, (i + 1) * size)))

export type Interval = { lo: number; hi: number }

/** 95% percentile bootstrap of the mean. */
export function bootstrap(xs: readonly number[], resamples = 2000, seed = 20261023): Interval {
  const u = rng(seed)
  const means = Array.from({ length: resamples }, () => {
    let sum = 0
    for (let i = 0; i < xs.length; i++) sum += xs[Math.floor(u() * xs.length)]!
    return sum / xs.length
  }).sort((a, b) => a - b)
  return { lo: quantile(means, 0.025), hi: quantile(means, 0.975) }
}

/**
 * 95% interval for the difference in average frame rate between two flights, resampling runs of `block`
 * neighbouring frames instead of single frames. Frames next to each other are alike, so a block of one
 * pretends to far more evidence than there is.
 */
export function blockInterval(a: readonly number[], b: readonly number[], block: number, resamples = 600, seed = 9): Interval {
  const u = rng(seed)
  const running = (xs: readonly number[]) => {
    const out = new Float64Array(xs.length + 1)
    for (const [i, x] of xs.entries()) out[i + 1] = out[i]! + x
    return out
  }
  const [sa, sb] = [running(a), running(b)]
  const draw = (s: Float64Array) => {
    const n = s.length - 1
    const picks = Math.max(1, Math.round(n / block))
    let sum = 0
    for (let i = 0; i < picks; i++) {
      const at = Math.floor(u() * (n - block + 1))
      sum += s[at + block]! - s[at]!
    }
    return (1000 * picks * block) / sum
  }
  const diffs = Array.from({ length: resamples }, () => draw(sb) - draw(sa)).sort((x, y) => x - y)
  return { lo: quantile(diffs, 0.025), hi: quantile(diffs, 0.975) }
}

export const fps = (ms: readonly number[]): number => 1000 / mean(ms)

/** How alike frames `lag` apart are, from -1 to 1. */
export function autocorrelation(xs: readonly number[], lag: number): number {
  const m = mean(xs)
  let top = 0
  let bottom = 0
  for (const [i, x] of xs.entries()) {
    bottom += (x - m) ** 2
    if (i + lag < xs.length) top += (x - m) * (xs[i + lag]! - m)
  }
  return top / bottom
}
