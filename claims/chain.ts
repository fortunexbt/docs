import { bitsChanged, build, edit, extendsHead, hashEntry, head, relink, verify, zero } from '../engines/chain.ts'
import { choice, claim, param } from './claim.ts'
import { once } from './tools.ts'

export const forgeries = ['just changes the number', 'also rebuilds the hashes', 'cuts the last entries off'] as const
export const ledger = [
  { seq: 1, text: 'Wheat, 40 t, to Rotterdam', amount: 9120 },
  { seq: 2, text: 'Urea, 25 t, to Santos', amount: 8475 },
  { seq: 3, text: 'Copper, 3 t, to Hamburg', amount: 27930 },
  { seq: 4, text: 'Inspection passed, Santos', amount: 180 },
  { seq: 5, text: 'Coffee, 12 t, to Genoa', amount: 58200 },
  { seq: 6, text: 'Balance settled', amount: 1310 },
]
export const chain = {
  forger: choice('chain.forger', 'a forger who', forgeries),
  pinned: choice('chain.pinned', 'the reader', ['has only the journal', 'also kept an old hash'], 0),
  amount: param('chain.amount', 'the amount in entry 3', 27930, { min: 0, max: 60000, step: 10 }),
  rounds: param('chain.rounds', 'the number of rounds', 64, { min: 1, max: 64 }),
}
export function forge(forger: number, entry: number, amount = 90) {
  const honest = build(ledger)
  if (forger === 2) return honest.slice(0, entry)
  const edited = edit(honest, entry - 1, { amount })
  return forger === 1 ? relink(edited, entry - 1) : edited
}
claim({
  id: 'chain.forger',
  chapter: 3,
  assume: { forger: chain.forger, pinned: chain.pinned },
  work: ({ forger, pinned }) => {
    const found = forge(forger, 3)
    return verify(found) !== null || (pinned === 1 && !extendsHead(found, head(build(ledger))))
  },
  print: {},
  say: 'If a forger {forger} at entry 3, a reader who {pinned} <can tell>.',
  holds: (r) => r,
  instead: () => 'cannot tell',
})
const diffusion = once((rounds: number) => {
  let bits = 0
  for (let i = 0; i < 24; i++)
    bits += bitsChanged(hashEntry({ seq: 1, text: 'Wheat', amount: 100 + i }, zero, rounds), hashEntry({ seq: 1, text: 'Wheat', amount: 101 + i }, zero, rounds)).filter(
      Boolean,
    ).length
  return bits / 24
})
claim({
  id: 'chain.rounds',
  chapter: 3,
  assume: { rounds: chain.rounds },
  work: ({ rounds }) => diffusion(rounds),
  print: { bits: (r) => r.toFixed(0) },
  say: 'After {rounds} of the 64 rounds, one changed digit has moved [bits] of the 256 output bits, <close to half>.',
  holds: (r) => Math.abs(r - 128) < 8,
  instead: () => 'which is a long way from half',
})
