/** The same flight twice: what has to be true for a recording of the controls to be a recording of the game. */

import { type Rng, rng } from './rng.ts'

export type Input = { at: number; turn: -1 | 0 | 1 }
export type Ship = { x: number; y: number; vx: number; vy: number; heading: number }

/** Sines come from a table built with plain arithmetic, because Math.sin may differ in its last bit between browsers. */
const table = new Float64Array(1025)
for (let i = 0; i <= 1024; i++) {
  const x = ((i / 1024) * Math.PI) / 2
  let term = x
  let sum = x
  for (let k = 1; k < 12; k++) {
    term *= (-x * x) / (2 * k * (2 * k + 1))
    sum += term
  }
  table[i] = sum
}
/** Sine of an angle in turns. */
export function sine(turns: number): number {
  const t = (turns - Math.floor(turns)) * 4
  const quarter = Math.floor(t)
  const f = quarter % 2 ? 1 - (t - quarter) : t - quarter
  const at = f * 1024
  const i = Math.min(1023, Math.floor(at))
  const v = table[i]! + (table[i + 1]! - table[i]!) * (at - i)
  return quarter < 2 ? v : -v
}
export const cosine = (turns: number): number => sine(turns + 0.25)

export const suns = [
  { x: -0.42, y: 0.1, mass: 0.075 },
  { x: 0.46, y: -0.16, mass: 0.11 },
] as const

/** One step of the physics. Only + - * / and square root, which IEEE 754 requires to be exact to the last bit everywhere. */
export function step(s: Ship, turn: number, gust: number, dt: number): Ship {
  let ax = 0
  let ay = 0
  for (const sun of suns) {
    const dx = sun.x - s.x
    const dy = sun.y - s.y
    const d2 = dx * dx + dy * dy + 0.0016
    const pull = sun.mass / (d2 * Math.sqrt(d2))
    ax += dx * pull
    ay += dy * pull
  }
  const heading = s.heading + turn * 0.55 * dt
  ax += 0.16 * cosine(heading) + gust * 0.5
  ay += 0.16 * sine(heading) - gust * 0.3
  const drag = 1 - 0.12 * dt
  const vx = (s.vx + ax * dt) * drag
  const vy = (s.vy + ay * dt) * drag
  let x = s.x + vx * dt
  let y = s.y + vy * dt
  // A soft wall keeps the flight in the picture.
  if (x > 1.2 || x < -1.2) x = x > 0 ? 2.4 - x : -2.4 - x
  if (y > 0.62 || y < -0.62) y = y > 0 ? 1.24 - y : -1.24 - y
  return { x, y, vx: x === s.x + vx * dt ? vx : -vx, vy: y === s.y + vy * dt ? vy : -vy, heading }
}

export const tick = 1 / 120
export type Setup = {
  /** Frames per second of the machine playing it back. */
  fps: number
  /** Share of each frame that wobbles, 0 to 1. */
  wobble?: number
  /** Advance by a fixed tick, or by however long the last frame took. */
  fixed: boolean
  /** Let sparks, drawn once per frame, take their random numbers from the game's own generator. */
  shared?: boolean
  seconds?: number
  seed?: number
}
/** Points and fingerprints come every tenth of a second. `trail` has four places for each of them, for drawing. */
export type Flight = { points: { x: number; y: number }[]; trail: { x: number; y: number }[]; prints: number[] }

const float = new Float64Array(5)
const bytes = new Uint8Array(float.buffer)
/** FNV-1a over the raw bits of the ship. Two ships match only if every bit does. */
export function fingerprint(s: Ship): number {
  float.set([s.x, s.y, s.vx, s.vy, s.heading])
  let h = 0x811c9dc5
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193)
  return h >>> 0
}

const turnAt = (inputs: readonly Input[], t: number) => {
  let turn = 0
  for (const i of inputs) if (i.at <= t + 1e-9) turn = i.turn
  return turn
}

/** Plays a recording of the controls back on a machine with the given frame rate. */
export function fly(inputs: readonly Input[], o: Setup): Flight {
  const { fps, wobble = 0, fixed, shared = false, seconds = 12, seed = 11 } = o
  const game: Rng = rng(seed)
  const frames: Rng = rng(seed + Math.round(fps * 10) + 1)
  const sparks: Rng = shared ? game : rng(seed + 77)
  let s: Ship = { x: -0.9, y: -0.35, vx: 0.24, vy: 0.12, heading: 0.06 }
  let clock = 0
  let ticks = 0
  let owed = 0
  let gust = 0
  let nextGust = 0
  const points = [{ x: s.x, y: s.y }]
  const trail = [{ x: s.x, y: s.y }]
  const prints = [fingerprint(s)]
  const sample = (time: number) => {
    while (trail.length <= seconds * 40 && time >= trail.length / 40 - 1e-9) trail.push({ x: s.x, y: s.y })
    while (points.length <= seconds * 10 && time >= points.length / 10 - 1e-9) {
      points.push({ x: s.x, y: s.y })
      prints.push(fingerprint(s))
    }
  }
  while (points.length <= seconds * 10) {
    const frame = (1 / fps) * (1 + wobble * (2 * frames() - 1))
    clock += frame
    sparks()
    if (fixed) {
      owed += frame
      while (owed >= tick) {
        const now = ticks * tick
        if (ticks % 120 === 0) gust = game() - 0.5
        s = step(s, turnAt(inputs, now), gust, tick)
        owed -= tick
        ticks++
        sample(ticks * tick)
      }
    } else {
      if (clock >= nextGust) {
        gust = game() - 0.5
        nextGust += 1
      }
      s = step(s, turnAt(inputs, clock), gust, frame)
      sample(clock)
    }
  }
  return { points, trail, prints }
}

/** The first tenth of a second at which two recordings differ in any bit, by bisection, or -1. */
export function parting(a: readonly number[], b: readonly number[]): number {
  if (a.every((x, i) => x === b[i])) return -1
  // Once two deterministic runs differ they stay different, which is what makes bisection fair.
  let lo = 0
  let hi = a.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (a[mid] === b[mid]) lo = mid + 1
    else hi = mid
  }
  return lo
}

export const demo: readonly Input[] = [
  { at: 0.4, turn: 1 },
  { at: 1.5, turn: 0 },
  { at: 2.3, turn: 1 },
  { at: 4.1, turn: -1 },
  { at: 5.6, turn: 0 },
  { at: 6.4, turn: 1 },
  { at: 8.8, turn: -1 },
  { at: 10.2, turn: 0 },
]
