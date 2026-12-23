/** What the best of many worthless ideas looks like. Every price series here is random by construction. */

import { mean, normal, phi, probit, rng } from './rng.ts'

export const year = 252

/** Daily returns of one made-up strategy: noise, plus an edge if you give it one. */
export function returns(seed: number, days: number, edge = 0): Float64Array {
  const u = rng(seed * 7919 + 11)
  // One percent a day. `edge` is an annual Sharpe ratio.
  return Float64Array.from({ length: days }, () => 0.01 * (normal(u) + edge / Math.sqrt(year)))
}

/** Sharpe ratio per year. */
export function sharpe(r: ArrayLike<number>): number {
  let sum = 0
  for (let i = 0; i < r.length; i++) sum += r[i]!
  const m = sum / r.length
  let squares = 0
  for (let i = 0; i < r.length; i++) squares += (r[i]! - m) ** 2
  return (m / Math.sqrt(squares / (r.length - 1))) * Math.sqrt(year)
}

export function moments(r: ArrayLike<number>): { skew: number; kurtosis: number } {
  const xs = Array.from(r)
  const m = mean(xs)
  const s = Math.sqrt(mean(xs.map((x) => (x - m) ** 2)))
  return { skew: mean(xs.map((x) => ((x - m) / s) ** 3)), kurtosis: mean(xs.map((x) => ((x - m) / s) ** 4)) }
}

/** The best of the first `n` strategies on the first stretch of days, and how it did on the days after. */
export type Best = { index: number; seen: number; unseen: number }
export type Universe = { series: Float64Array[]; split: number; seen: number[]; unseen: number[] }

export function universe(count: number, days = 504, split = 252, edges: Record<number, number> = {}, seed = 0): Universe {
  const series = Array.from({ length: count }, (_, i) => returns(seed * 100003 + i, days, edges[i] ?? 0))
  return { series, split, seen: series.map((r) => sharpe(r.subarray(0, split))), unseen: series.map((r) => sharpe(r.subarray(split))) }
}

export function best(u: Universe, n: number): Best {
  let index = 0
  for (let i = 1; i < n; i++) if (u.seen[i]! > u.seen[index]!) index = i
  return { index, seen: u.seen[index]!, unseen: u.unseen[index]! }
}

const euler = 0.5772156649015329

/** Expected best of `n` independent standard normals (Bailey and López de Prado, 2014, equation 1). */
export function expectedMax(n: number): number {
  if (n < 2) return 0
  return (1 - euler) * probit(1 - 1 / n) + euler * probit(1 - 1 / (n * Math.E))
}

/** Sharpe ratio, per year, that luck alone is expected to reach after `n` attempts on `days` of prices. */
export const luck = (n: number, days: number): number => (expectedMax(n) * Math.sqrt(year)) / Math.sqrt(days - 1)

/** One-sided p-value of a yearly Sharpe ratio against zero, with the correction for skew and fat tails. */
export function pValue(sr: number, days: number, skew = 0, kurtosis = 3, benchmark = 0): number {
  const s = sr / Math.sqrt(year)
  const b = benchmark / Math.sqrt(year)
  return 1 - phi(((s - b) * Math.sqrt(days - 1)) / Math.sqrt(1 - skew * s + ((kurtosis - 1) / 4) * s * s))
}

/** Šidák: the p-value one attempt must beat so that `n` attempts together keep a 5% chance of a false alarm. */
export const cutoff = (n: number, alpha = 0.05): number => 1 - (1 - alpha) ** (1 / n)

/** Chance that at least one of `n` worthless ideas passes an ordinary 5% test. */
export const falseAlarm = (n: number, alpha = 0.05): number => 1 - (1 - alpha) ** n
