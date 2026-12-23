import { blockInterval, difference, measure, order, type Schedule } from '../engines/pairs.ts'
import { claim, param } from './claim.ts'
import { flights } from './data.ts'
import { once } from './tools.ts'

export const pairs = {
  slope: param('pairs.slope', 'the slowdown', 2, { min: 0, max: 3, step: 0.05, show: (v) => `${v.toFixed(2)} ms` }),
  bend: param('pairs.bend', 'the bend', 0, { min: -8, max: 8, step: 0.25, show: (v) => `${v.toFixed(2)} ms` }),
  block: param('pairs.block', 'the block length', 60, { min: 1, max: 121, step: 5, show: (v) => (v === 1 ? '1 frame' : `${v} frames`) }),
  effect: -0.4,
}
export const estimate = (schedule: Schedule, slope: number, bend: number) => difference(measure(order(schedule), 16, pairs.effect, { slope, bend }))
claim({
  id: 'pairs.order',
  chapter: 5,
  assume: { slope: pairs.slope },
  work: ({ slope }) => ({ naive: estimate('AABB', slope, 0), abba: estimate('ABBA', slope, 0) }),
  print: { naive: (r) => `${Math.abs(r.naive).toFixed(2)} ms ${r.naive > 0 ? 'slower' : 'faster'}` },
  say: 'B is truly 0.4 ms faster. If the machine slows by {slope} while you test, running all of A and then all of B makes B look [naive], <so the wrong one wins>.',
  holds: (r) => r.naive > 0,
  instead: () => 'so the right one still wins, by the wrong margin',
})
claim({
  id: 'pairs.bend',
  chapter: 5,
  assume: { bend: pairs.bend },
  work: ({ bend }) => ({ abba: Math.abs(estimate('ABBA', 2, bend) - pairs.effect), long: Math.abs(estimate('ABBABAAB', 2, bend) - pairs.effect) }),
  print: { abba: (r) => `${r.abba.toFixed(3)} ms`, long: (r) => `${r.long.toFixed(3)} ms` },
  say: 'When the slowdown bends by {bend}, A-B-B-A is out by [abba] and A-B-B-A-B-A-A-B by [long], <so the short order is good enough>.',
  holds: (r) => r.abba < 0.05,
  instead: () => 'so the short order is not good enough',
})
export const resampled = once((block: number) => blockInterval(flights.baseline, flights.candidate, block, 500))
claim({
  id: 'pairs.frames',
  chapter: 5,
  assume: { block: pairs.block },
  work: ({ block }) => resampled(block),
  print: { lo: (r) => r.lo.toFixed(1), hi: (r) => `${r.hi > 0 ? '+' : ''}${r.hi.toFixed(1)}` },
  say: 'Resample the two real flights {block} at a time and the difference is somewhere between [lo] and [hi] FPS, <which includes no difference at all>.',
  holds: (r) => r.lo < 0 && r.hi > 0,
  instead: () => 'which looks like a real difference and is not',
})
