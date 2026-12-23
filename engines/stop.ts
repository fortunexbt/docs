import { type Rng, rng } from './rng.ts'

/**
 * Stopping a call that is already running.
 *
 * One tool call works through several steps. Each step looks at the stop, waits a moment, then does
 * something that cannot be undone (an effect). The four designs differ only in where and how they look.
 * The model follows switchyard_guard's StopController: a lock around the look and the effect, and a
 * generation number that a reset moves on.
 */

export type Design = 'once' | 'checkpoint' | 'commit' | 'generation'
export const designs: readonly Design[] = ['once', 'checkpoint', 'commit', 'generation']

export type Step = { check: number; start: number; end: number }
export type Plan = { steps: Step[]; length: number }

/** `gap` is the time between looking at the stop and acting on the answer. */
export function plan(count = 6, period = 100, gap = 26, effect = 22): Plan {
  const steps = Array.from({ length: count }, (_, i) => {
    const check = 18 + i * period
    return { check, start: check + gap, end: check + gap + effect }
  })
  return { steps, length: 18 + count * period }
}

export type Outcome = {
  /** When stop() returned to the person who pressed it. */
  acknowledged: number
  /** When the call noticed, or null if it ran to the end. */
  halted: number | null
  /** Index and fate of every effect that ran. */
  effects: { step: number; fate: 'before' | 'straddles' | 'after' }[]
}

/** Runs the plan with a stop at `stop` and, optionally, a reset at `reset`. Times are milliseconds. */
export function run(p: Plan, design: Design, stop: number, reset = Infinity): Outcome {
  const locked = design === 'commit' || design === 'generation'
  // With the lock, a stop pressed during an effect waits for the effect to end before it latches.
  const during = locked ? p.steps.find((s) => s.start <= stop && stop < s.end) : undefined
  const latched = during ? during.end : stop
  const opened = Math.max(reset, latched)
  const stopped = (t: number) => {
    if (t < latched) return false
    return design === 'generation' ? true : t < opened
  }
  const effects: Outcome['effects'] = []
  let halted: number | null = null
  for (const [step, s] of p.steps.entries()) {
    if (design === 'once' ? step === 0 && stopped(s.check) : stopped(s.check)) {
      halted = s.check
      break
    }
    if (locked && stopped(s.start)) {
      halted = s.start
      break
    }
    effects.push({ step, fate: s.end <= latched ? 'before' : s.start >= latched ? 'after' : 'straddles' })
  }
  return { acknowledged: latched, halted, effects }
}

/** Effects that began, or were still going, after stop() had returned. The number that has to be zero. */
export const escaped = (o: Outcome): number => o.effects.filter((e) => e.fate !== 'before').length

/** The share of press times that let at least one effect escape, over every whole millisecond of the call. */
export function leakRate(p: Plan, design: Design, resetAfter = Infinity): number {
  let leaks = 0
  for (let t = 0; t < p.length; t++) if (escaped(run(p, design, t, t + resetAfter)) > 0) leaks++
  return leaks / p.length
}

/* The same race on a process table: a number is looked up, time passes, the number is used. */

export type Process = { pid: number; start: number; end: number }

/** A busy machine with few process numbers. Numbers are handed out in order and reused after a wrap. */
export function processTable(seed: number, slots = 9, until = 1000): Process[] {
  const u: Rng = rng(seed)
  const out: Process[] = []
  const freeAt = new Array<number>(slots).fill(0)
  let t = 0
  let pid = 0
  while (t < until) {
    for (let tries = 0; tries < slots && freeAt[pid]! > t; tries++) pid = (pid + 1) % slots
    if (freeAt[pid]! <= t) {
      const life = 60 + 330 * u() ** 2
      out.push({ pid, start: Math.round(t), end: Math.round(t + life) })
      freeAt[pid] = Math.round(t + life) + 8
      pid = (pid + 1) % slots
    }
    t += 14 + 34 * u()
  }
  return out
}

export const owner = (table: readonly Process[], pid: number, t: number): Process | undefined => table.find((p) => p.pid === pid && p.start <= t && t < p.end)

export type Signal = { target: Process; hit: Process | undefined; verdict: 'right' | 'wrong' | 'gone' | 'refused' }

/** Look at `pid` at time `look`, then send the signal at time `act`, with or without checking the start time again. */
export function signal(table: readonly Process[], pid: number, look: number, act: number, identity: boolean): Signal | undefined {
  const target = owner(table, pid, look)
  if (!target) return undefined
  const hit = owner(table, pid, act)
  if (!hit) return { target, hit, verdict: 'gone' }
  if (hit === target) return { target, hit, verdict: 'right' }
  return identity ? { target, hit: undefined, verdict: 'refused' } : { target, hit, verdict: 'wrong' }
}
