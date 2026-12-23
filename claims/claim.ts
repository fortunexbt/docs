/**
 * A sentence that knows how far it can be pushed.
 *
 * A claim is a sentence, the assumptions it rests on, the engine that computes its numbers, and a test of
 * the words. Sweeping an assumption across its range shows where the words stop being true. That range is
 * the claim's tolerance, and a claim that nothing can make false is rejected by scripts/check-claims.ts.
 */
import { type Signal, signal } from '@preact/signals-core'

export type Param = {
  id: string
  /** What the reader is moving, as it reads in "holds until ___ reaches 40%". */
  name: string
  at: Signal<number>
  start: number
  min: number
  max: number
  step: number
  show: (v: number) => string
  /** For a choice between named things. The value is an index into this list. */
  options?: readonly string[]
}

const all = new Map<string, Param>()
export const params: ReadonlyMap<string, Param> = all

type Range = { min: number; max: number; step?: number; show?: (v: number) => string }
export function param(id: string, name: string, start: number, range: Range): Param {
  const { min, max, step = 1, show = (v) => v.toLocaleString('en-GB') } = range
  if (all.has(id)) throw new Error(`two parameters are called ${id}`)
  const p: Param = { id, name, at: signal(start), start, min, max, step, show }
  all.set(id, p)
  return p
}
export function choice(id: string, name: string, options: readonly string[], start = 0): Param {
  const p = param(id, name, start, { min: 0, max: options.length - 1, show: (v) => options[v]! })
  p.options = options
  return p
}

export const steps = (p: Param): number[] => Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => settle(p, p.min + i * p.step))
/** Rounds to the parameter's grid and range, so 0.1 + 0.2 never shows up as an assumption. */
export function settle(p: Param, v: number): number {
  const on = Math.round((Math.min(p.max, Math.max(p.min, v)) - p.min) / p.step) * p.step + p.min
  return Math.round(on * 1e9) / 1e9
}

export type Values<A = Record<string, Param>> = { [K in keyof A]: number }
// biome-ignore lint/suspicious/noExplicitAny: a registry of claims cannot name each one's own types
export type Claim<A extends Record<string, Param> = any, R = any> = {
  id: string
  chapter: number
  /** Slots in the sentence, by name. The first is the one the ruler sweeps. */
  assume: A
  work: (a: Values<A>) => R
  /** Computed words and numbers, by slot name. */
  print: Record<string, (r: R, a: Values<A>) => string>
  /** {assumption}, [computed] and <the words that are being claimed>. */
  say: string
  holds: (r: R, a: Values<A>) => boolean
  /** What is true instead, once the claimed words are not. */
  instead: (r: R, a: Values<A>) => string
}

const registry = new Map<string, Claim>()
export const claims: ReadonlyMap<string, Claim> = registry
export function claim<A extends Record<string, Param>, R>(c: Claim<A, R>): Claim<A, R> {
  if (registry.has(c.id)) throw new Error(`two claims are called ${c.id}`)
  registry.set(c.id, c)
  return c
}

export const assumed = (c: Claim): Record<string, Param> => c.assume
export const starts = (c: Claim): Values => Object.fromEntries(Object.entries(assumed(c)).map(([k, p]) => [k, p.start]))
export const current = (c: Claim): Values => Object.fromEntries(Object.entries(assumed(c)).map(([k, p]) => [k, p.at.value]))

export type Part = { kind: 'text' | 'assumption' | 'computed'; text: string; slot?: string; claimed: boolean }

export function parts(c: Claim, a: Values, r: unknown = c.work(a)): Part[] {
  const out: Part[] = []
  let claimed = false
  for (const [token] of c.say.matchAll(/\{\w+\}|\[\w+\]|<|>|[^{}[\]<>]+/g)) {
    if (token === '<') claimed = true
    else if (token === '>') claimed = false
    else if (token[0] === '{') {
      const slot = token.slice(1, -1)
      out.push({ kind: 'assumption', slot, text: c.assume[slot]!.show(a[slot]!), claimed })
    } else if (token[0] === '[') {
      const slot = token.slice(1, -1)
      out.push({ kind: 'computed', slot, text: c.print[slot]!(r, a), claimed })
    } else out.push({ kind: 'text', text: token, claimed })
  }
  return out
}
export const sentence = (c: Claim, a: Values): string =>
  parts(c, a)
    .map((p) => p.text)
    .join('')

/** Is the sentence true at each step of one assumption, with the others left where they are? */
export function sweep(c: Claim, slot: string, a: Values): boolean[] {
  return steps(c.assume[slot]!).map((v) => {
    const at = { ...a, [slot]: v }
    return c.holds(c.work(at), at)
  })
}

export type Tolerance = { lo: number; hi: number; breaksBelow: boolean; breaksAbove: boolean }

/** The stretch around `v` where the sentence keeps the same truth value. */
export function tolerance(p: Param, truth: readonly boolean[], v: number): Tolerance {
  const grid = steps(p)
  const i = grid.indexOf(settle(p, v))
  let lo = i
  let hi = i
  while (lo > 0 && truth[lo - 1] === truth[i]) lo--
  while (hi < grid.length - 1 && truth[hi + 1] === truth[i]) hi++
  return { lo: grid[lo]!, hi: grid[hi]!, breaksBelow: lo > 0, breaksAbove: hi < grid.length - 1 }
}

/** The tolerance in words. */
export function explain(p: Param, truth: readonly boolean[], v: number): string {
  const grid = steps(p)
  const now = truth[grid.indexOf(settle(p, v))]
  if (p.options) {
    const other = grid.filter((_, i) => truth[i] !== now)
    if (!other.length) return `${now ? 'True' : 'False'} for every choice here.`
    const list = other.map((i) => `“${p.options![i]!}”`)
    const some = list.length > 3 ? `${list.length} of the ${grid.length} choices` : list.length > 1 ? `${list.slice(0, -1).join(', ')} or ${list.at(-1)}` : list[0]!
    return now ? `Stops being true with ${some}.` : `Becomes true with ${some}.`
  }
  const t = tolerance(p, truth, v)
  const word = now ? 'True' : 'False'
  if (t.breaksBelow && t.breaksAbove) return `${word} from ${p.show(t.lo)} to ${p.show(t.hi)}.`
  if (t.breaksBelow) return `${word} from ${p.show(t.lo)} up.`
  if (t.breaksAbove) return `${word} up to ${p.show(t.hi)}.`
  return `${word} everywhere from ${p.show(p.min)} to ${p.show(p.max)}.`
}
