import { clear, expected, market } from '../engines/rings.ts'
import { claim, param } from './claim.ts'
import { once, percent } from './tools.ts'

export const rings = {
  taste: param('rings.taste', 'the chance of a match', 0.16, { min: 0.08, max: 0.4, step: 0.02, show: (v) => percent(v) }),
  longest: param('rings.longest', 'the longest ring', 5, { min: 2, max: 8 }),
  fail: param('rings.fail', 'the failure rate', 0.2, { min: 0, max: 0.4, step: 0.02, show: (v) => percent(v) }),
}
export const served = once((taste: number, longest: number, fail: number) => {
  let sum = 0
  for (let i = 0; i < 40; i++) sum += clear(market(9, taste, 100 + i), longest, expected(fail)).worth
  return sum / 360
})
claim({
  id: 'rings.pairs',
  chapter: 9,
  assume: { taste: rings.taste },
  work: ({ taste }) => ({ pairs: served(taste, 2, 0), any: served(taste, 9, 0) }),
  print: { pairs: (r) => percent(r.pairs), any: (r) => percent(r.any) },
  say: 'If any lot suits any trader with a chance of {taste}, swaps in pairs serve [pairs] of them and rings of any length serve [any], <more than twice as many>.',
  holds: (r) => r.any > 2 * r.pairs,
  instead: () => 'which is less than double',
})
claim({
  id: 'rings.fail',
  chapter: 9,
  assume: { fail: rings.fail },
  work: ({ fail }) => ({ three: served(0.2, 3, fail), long: served(0.2, 9, fail) }),
  print: { three: (r) => percent(r.three, 1), long: (r) => percent(r.long, 1) },
  say: 'When {fail} of traders fail to deliver and take their ring down with them, rings of up to three serve [three] and rings of any length [long], <so rings longer than three add almost nothing>.',
  holds: (r) => r.long - r.three < 0.03,
  instead: (r) => `so longer rings still add ${percent(r.long - r.three, 1)}`,
})
