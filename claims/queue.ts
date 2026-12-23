import { kingman, line } from '../engines/queue.ts'
import { choice, claim, param } from './claim.ts'
import { once, percent } from './tools.ts'

export const stepNames = ['cutting', 'glazing', 'packing'] as const
export const queue = {
  load: param('queue.load', 'how busy you are', 0.9, { min: 0.3, max: 0.98, step: 0.01, show: (v) => percent(v) }),
  cv: param('queue.cv', 'the unevenness', 1, { min: 0, max: 1.5, step: 0.1, show: (v) => v.toFixed(1) }),
  widen: choice('queue.widen', 'the step', stepNames, 2),
}
claim({
  id: 'queue.busy',
  chapter: 8,
  assume: { load: queue.load },
  work: ({ load }) => ({ wait: kingman(load), less: kingman(load - 0.1) }),
  print: { wait: (r) => r.wait.toFixed(1), less: (_r, a) => percent(a.load - 0.1) },
  say: 'Someone busy {load} of the time keeps each job waiting [wait] times as long as it takes to do, <more than double the wait at [less]>.',
  holds: (r) => r.wait > 2 * r.less,
  instead: (r) => `only ${(r.wait / r.less).toFixed(1)} times the wait ten points lower`,
})
claim({
  id: 'queue.uneven',
  chapter: 8,
  assume: { cv: queue.cv },
  work: ({ cv }) => kingman(0.9, cv, cv),
  print: { wait: (r) => r.toFixed(1) },
  say: 'At the same 90%, with an unevenness of {cv}, the wait is [wait] jobs, <so the queue is made by the unevenness and not by the work>.',
  holds: (r) => r > 1,
  instead: () => 'which is hardly a queue, with exactly as much work to do',
})
export const lineRates = [1.4, 1, 1.6]
export const output = once(
  (widen: number, by: number) =>
    line(
      lineRates.map((rate, k) => ({ rate: k === widen ? rate * by : rate })),
      { jobs: 1200, arrivalRate: 1.3, cv: 0.5 },
    ).throughput,
)
claim({
  id: 'queue.limit',
  chapter: 8,
  assume: { widen: queue.widen },
  work: ({ widen }) => output(widen, 1.5) / output(widen, 1) - 1,
  print: { gain: (r) => percent(r, 1) },
  say: 'Make {widen} half as fast again and the whole line finishes [gain] more work, <which is nothing>.',
  holds: (r) => r < 0.01,
  instead: () => 'because this is the step that limits it',
})
