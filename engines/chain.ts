/** A hash-chained journal: what it catches, what it misses, and what a published head adds. */

import { hex, sha256 } from './sha256.ts'

export type Entry = { seq: number; text: string; amount: number }
export type Link = Entry & { prev: string; hash: string }

export const zero = '0'.repeat(64)

/** The exact bytes that are hashed. JSON with a fixed key order, so there is one spelling of every entry. */
export const canonical = (e: Entry, prev: string): string => JSON.stringify([prev, e.seq, e.text, e.amount])

export const hashEntry = (e: Entry, prev: string, rounds = 64): string => hex(sha256(new TextEncoder().encode(canonical(e, prev)), rounds))

export function build(entries: readonly Entry[]): Link[] {
  let prev = zero
  return entries.map((e) => {
    const link = { ...e, prev, hash: hashEntry(e, prev) }
    prev = link.hash
    return link
  })
}

export type Fault = { at: number; why: 'contents' | 'link' | 'sequence' }

/** The first place the journal contradicts itself, reading forward from the start, or null. */
export function verify(chain: readonly Link[]): Fault | null {
  let prev = zero
  for (const [i, link] of chain.entries()) {
    if (link.seq !== i + 1) return { at: i, why: 'sequence' }
    if (link.prev !== prev) return { at: i, why: 'link' }
    if (hashEntry(link, link.prev) !== link.hash) return { at: i, why: 'contents' }
    prev = link.hash
  }
  return null
}

/** Changes an entry and leaves every stored hash alone, as someone editing a file would. */
export const edit = (chain: readonly Link[], at: number, change: Partial<Entry>): Link[] => chain.map((l, i) => (i === at ? { ...l, ...change } : l))

/** Rebuilds the hashes from `at` onward, as someone who understands the format would. */
export const relink = (chain: readonly Link[], at: number): Link[] => {
  const kept = chain.slice(0, at)
  const out = [...kept]
  let prev = kept.at(-1)?.hash ?? zero
  for (const { seq, text, amount } of chain.slice(at)) {
    const e = { seq, text, amount }
    const link = { ...e, prev, hash: hashEntry(e, prev) }
    out.push(link)
    prev = link.hash
  }
  return out
}

/** Someone else wrote down the length and last hash at some moment. Does this journal still contain that moment? */
export type Head = { length: number; hash: string }
export const head = (chain: readonly Link[]): Head => ({ length: chain.length, hash: chain.at(-1)?.hash ?? zero })
export const extendsHead = (chain: readonly Link[], h: Head): boolean => h.length === 0 || chain[h.length - 1]?.hash === h.hash

/** How many of the 256 output bits differ between two hashes. */
export function bitsChanged(a: string, b: string): boolean[] {
  const out: boolean[] = []
  for (let i = 0; i < 64; i++) {
    const x = Number.parseInt(a[i]!, 16) ^ Number.parseInt(b[i]!, 16)
    for (let bit = 3; bit >= 0; bit--) out.push(((x >> bit) & 1) === 1)
  }
  return out
}
