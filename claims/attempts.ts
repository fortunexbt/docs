import { cutoff, luck } from '../engines/trials.ts'
import { claim, param } from './claim.ts'

export const trials = {
  attempts: param('trials.attempts', 'the number of attempts', 200, { min: 1, max: 400 }),
  counted: param('trials.counted', 'the count', 51, { min: 1, max: 100 }),
  years: param('trials.years', 'the length of the test', 1, { min: 1, max: 10, show: (v) => (v === 1 ? '1 year' : `${v} years`) }),
}
claim({
  id: 'trials.luck',
  chapter: 6,
  assume: { attempts: trials.attempts, years: trials.years },
  work: ({ attempts, years }) => luck(attempts, 252 * years),
  print: { sharpe: (r) => r.toFixed(2) },
  say: 'Test {attempts} worthless trading ideas on {years} of prices and the best should show a Sharpe ratio near [sharpe], <good enough to fool most people>.',
  holds: (r) => r >= 2,
  instead: () => 'below the 2 that turns heads',
})
claim({
  id: 'trials.cutoff',
  chapter: 6,
  assume: { counted: trials.counted },
  work: ({ counted }) => cutoff(counted),
  print: { cut: (r) => r.toFixed(6) },
  say: 'An idea whose luck test gives 0.001 has to beat [cut] when {counted} attempts have been counted, <and it does>.',
  holds: (r) => 0.001 < r,
  instead: () => 'and it no longer does',
})
