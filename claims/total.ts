import { add, coincidence, read, write } from '../engines/table.ts'
import { claim, param } from './claim.ts'
import { wiki } from './data.ts'
import { once, percent } from './tools.ts'

const senators = wiki['204_246'].slice(1)
export const total = {
  rows: param('total.rows', 'the number of rows added', 10, { min: 1, max: 10 }),
  size: param('total.size', 'the largest value', 5, { min: 2, max: 60 }),
  count: param('total.count', 'the number of rows', 4, { min: 4, max: 20 }),
}
export const sumOf = (n: number) => add(senators.slice(0, n).map((r) => read(r[5]!)!))
claim({
  id: 'total.double',
  chapter: 4,
  assume: { rows: total.rows },
  work: ({ rows }) => ({ got: sumOf(rows), truth: sumOf(9) }),
  print: { got: (r) => write(r.got), truth: (r) => write(r.truth) },
  say: 'Add the first {rows} rows of the Senators column and you get [got], <exactly twice the true [truth]>.',
  holds: (r) => r.got.units === 2n * r.truth.units,
  instead: (r) => (r.got.units === r.truth.units ? 'exactly right' : `short of the true ${write(r.truth)}`),
})
export const byLuck = once((count: number, size: number) => coincidence(count, size))
claim({
  id: 'total.luck',
  chapter: 4,
  assume: { size: total.size, count: total.count },
  work: ({ size, count }) => byLuck(count, size),
  print: { luck: (r) => percent(r, 1) },
  say: 'In {count} rows of whole numbers up to {size}, one row equals the sum of the rest by pure luck [luck] of the time, <more than once in a hundred tables>.',
  holds: (r) => r > 0.01,
  instead: () => 'once in a hundred tables or less',
})
