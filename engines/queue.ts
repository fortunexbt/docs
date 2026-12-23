/** Waiting lines: a simulation, and the formulas it has to agree with. */

import { rng } from './rng.ts'

/** Service times with mean 1 and a chosen coefficient of variation: 0 is clockwork, 1 is exponential, 2 is wild. */
export function draw(u: number, cv: number): number {
  if (cv === 0) return 1
  if (cv === 1) return -Math.log(1 - u)
  // A Weibull with the wanted spread, because it inverts from one uniform and so keeps paired runs in step.
  const k = shape(cv)
  return (-Math.log(1 - u)) ** (1 / k) / gamma(1 + 1 / k)
}

const cache = new Map<number, number>()
/** The Weibull shape whose coefficient of variation is `cv`, by bisection. */
function shape(cv: number): number {
  const hit = cache.get(cv)
  if (hit) return hit
  let lo = 0.2
  let hi = 60
  for (let i = 0; i < 80; i++) {
    const k = (lo + hi) / 2
    const found = Math.sqrt(gamma(1 + 2 / k) / gamma(1 + 1 / k) ** 2 - 1)
    if (found > cv) lo = k
    else hi = k
  }
  cache.set(cv, lo)
  return lo
}

/** Lanczos approximation. */
export function gamma(z: number): number {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z))
  const g = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ]
  let x = g[0]!
  for (let i = 1; i < 9; i++) x += g[i]! / (z - 1 + i)
  const t = z + 6.5
  return Math.sqrt(2 * Math.PI) * t ** (z - 0.5) * Math.exp(-t) * x
}

export type Job = { arrive: number; start: number; end: number }

/** One line feeding `servers` identical servers. Arrivals and services come from separate streams, so changing one never reshuffles the other. */
export function station(o: { jobs: number; load: number; servers?: number; arrivalCv?: number; serviceCv?: number; seed?: number }): Job[] {
  const { jobs, load, servers = 1, arrivalCv = 1, serviceCv = 1, seed = 1 } = o
  const [ua, us] = [rng(seed), rng(seed + 5000)]
  const free = new Array<number>(servers).fill(0)
  const out: Job[] = []
  let arrive = 0
  for (let i = 0; i < jobs; i++) {
    arrive += draw(ua(), arrivalCv) / (load * servers)
    let s = 0
    for (let k = 1; k < servers; k++) if (free[k]! < free[s]!) s = k
    const start = Math.max(arrive, free[s]!)
    const end = start + draw(us(), serviceCv)
    free[s] = end
    out.push({ arrive, start, end })
  }
  return out
}

/** Average wait before service, in service times, once the start-up is dropped. */
export function meanWait(jobs: readonly Job[], warmup = 0.1): number {
  const kept = jobs.slice(Math.floor(jobs.length * warmup))
  return kept.reduce((a, j) => a + j.start - j.arrive, 0) / kept.length
}

/** Average number in the station between two times, counted directly rather than inferred. */
export function inStation(jobs: readonly Job[], from: number, to: number): number {
  let area = 0
  for (const j of jobs) area += Math.max(0, Math.min(to, j.end) - Math.max(from, j.arrive))
  return area / (to - from)
}

/** Kingman's approximation for one server, in service times. Exact when arrivals are Poisson. */
export const kingman = (load: number, arrivalCv = 1, serviceCv = 1): number => (load / (1 - load)) * ((arrivalCv ** 2 + serviceCv ** 2) / 2)

/** Exact wait for Poisson arrivals and exponential service at `servers` servers (Erlang's C formula). */
export function erlangWait(load: number, servers: number): number {
  const a = load * servers
  let term = 1
  let sum = 1
  for (let k = 1; k < servers; k++) {
    term *= a / k
    sum += term
  }
  const last = (term * a) / servers / (1 - load)
  return last / (sum + last) / (servers * (1 - load))
}

/* A line of steps, one after another. */

export type Step = { rate: number }
export type Line = { jobs: { at: number[] }[]; limit: number; throughput: number }

/** Pushes jobs through every step in turn. `at[k]` is when a job leaves step k-1 and joins step k's queue. */
export function line(steps: readonly Step[], o: { jobs: number; arrivalRate: number; cv?: number; seed?: number }): Line {
  const { jobs, arrivalRate, cv = 1, seed = 1 } = o
  const ua = rng(seed)
  // One stream per step: widening step 2 leaves every other step's luck exactly as it was.
  const us = steps.map((_, k) => rng(seed + 100 * (k + 1)))
  const free = steps.map(() => 0)
  let t = 0
  const out = Array.from({ length: jobs }, () => {
    t += draw(ua(), cv) / arrivalRate
    const at = [t]
    for (const [k, s] of steps.entries()) {
      const end = Math.max(at[k]!, free[k]!) + draw(us[k]!(), cv) / s.rate
      free[k] = end
      at.push(end)
    }
    return { at }
  })
  const slowest = steps.reduce((m, s, k) => (s.rate < steps[m]!.rate ? k : m), 0)
  const last = out.at(-1)!.at.at(-1)!
  return { jobs: out, limit: slowest, throughput: jobs / last }
}

/** How many jobs are waiting or being worked on at each step at time `t`. */
export function levels(l: Line, t: number): number[] {
  const n = l.jobs[0]!.at.length - 1
  const out = new Array<number>(n).fill(0)
  for (const j of l.jobs) for (let k = 0; k < n; k++) if (j.at[k]! <= t && t < j.at[k + 1]!) out[k]!++
  return out
}
