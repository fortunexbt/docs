/** When a sound really starts, and what a person's taps say about their sense of time. */

import { mean, normal, rng, sd } from './rng.ts'

/* Scheduling. A timer wakes up every `every` ms unless the page is busy. */

export type Note = { due: number; played: number }
export type Busy = { from: number; to: number }

/** When a timer callback due at `t` really runs, if the page is busy for a while. */
export const wakes = (t: number, busy: Busy): number => (t >= busy.from && t < busy.to ? busy.to : t)

/** The obvious way: play each note from its own timer. */
export const byTimer = (count: number, gap: number, busy: Busy): Note[] => Array.from({ length: count }, (_, i) => ({ due: i * gap, played: wakes(i * gap, busy) }))

/**
 * The audio-clock way (Chris Wilson, 2013). A timer that may run late hands every note due within `ahead` ms
 * to the audio clock, which plays it exactly on time. A note is late only if nobody woke up before it was due.
 */
export function byClock(count: number, gap: number, busy: Busy, every: number, ahead: number): Note[] {
  const notes: Note[] = []
  let last = -Infinity
  for (let k = 0; notes.length < count; k++) {
    const now = Math.max(last, wakes(k * every - ahead, busy))
    last = now
    while (notes.length < count && notes.length * gap <= now + ahead) {
      const due = notes.length * gap
      notes.push({ due, played: Math.max(due, now) })
    }
  }
  return notes
}

export const late = (notes: readonly Note[]): number => notes.filter((n) => n.played > n.due + 1e-9).length

/* Scoring. */

/** The nearest tap to each beat, if one landed within half a beat. */
export function match(beats: readonly number[], taps: readonly number[]): (number | null)[] {
  const gap = beats.length > 1 ? beats[1]! - beats[0]! : Infinity
  return beats.map((b) => {
    let found: number | null = null
    for (const t of taps) if (Math.abs(t - b) < gap / 2 && (found === null || Math.abs(t - b) < Math.abs(found))) found = t - b
    return found
  })
}

/** Offsets split into three separate faults: early or late, speeding up or slowing down, and plain scatter. */
export type Score = { n: number; bias: number; drift: number; scatter: number }

export function score(offsets: readonly (number | null)[]): Score {
  const points = offsets.flatMap((y, x) => (y === null ? [] : [{ x, y }]))
  const n = points.length
  if (n < 3) return { n, bias: n ? mean(points.map((p) => p.y)) : 0, drift: 0, scatter: 0 }
  const mx = mean(points.map((p) => p.x))
  const bias = mean(points.map((p) => p.y))
  const drift = points.reduce((a, p) => a + (p.x - mx) * (p.y - bias), 0) / points.reduce((a, p) => a + (p.x - mx) ** 2, 0)
  const left = points.reduce((a, p) => a + (p.y - bias - drift * (p.x - mx)) ** 2, 0)
  return { n, bias, drift, scatter: Math.sqrt(left / (n - 2)) }
}

/** A made-up drummer with known faults, for testing the score and for showing it before you have tapped. */
export function drummer(beats: number, bias: number, drift: number, scatter: number, seed = 2): number[] {
  const u = rng(seed)
  return Array.from({ length: beats }, (_, i) => bias + drift * (i - (beats - 1) / 2) + scatter * normal(u))
}

export { sd }
