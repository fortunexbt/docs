import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { autocorrelation, blockInterval, blocks, bootstrap, difference, fps, measure, order, type Schedule } from './pairs.ts'

const error = (s: Schedule, slope: number, bend: number) => difference(measure(order(s), 16, 0.4, { slope, bend })) - 0.4

test('a straight drift fools AABB and ABAB and cancels exactly in ABBA', () => {
  assert.ok(Math.abs(error('AABB', 2, 0)) > 1)
  assert.ok(Math.abs(error('ABAB', 2, 0)) > 0.1)
  assert.ok(Math.abs(error('ABBA', 2, 0)) < 1e-12)
})

test('a bend survives ABBA and cancels in ABBABAAB', () => {
  assert.ok(Math.abs(error('ABBA', 0, 2)) > 0.01)
  assert.ok(Math.abs(error('ABBABAAB', 0, 2)) < 1e-12)
  assert.ok(Math.abs(error('ABBABAAB', 3, 2)) < 1e-12)
})

test('the interval covers the truth about 95% of the time with enough blocks', () => {
  let covered = 0
  for (let seed = 0; seed < 400; seed++) {
    const { lo, hi } = bootstrap(blocks(measure(order('ABBA', 80), 16, 0.4, { slope: 1, bend: 0 }, 0.5, seed)), 400, seed)
    if (lo <= 0.4 && 0.4 <= hi) covered++
  }
  assert.ok(covered / 400 > 0.89 && covered / 400 < 0.98, `${covered / 400}`)
})

test('real frames are not independent, and pretending they are shrinks the interval', () => {
  const { baseline, candidate } = JSON.parse(readFileSync(new URL('../data/vendor/frames.json', import.meta.url), 'utf8')) as Record<'baseline' | 'candidate', number[]>
  // The published averages for this pair.
  assert.equal(fps(baseline).toFixed(2), '101.78')
  assert.equal(fps(candidate).toFixed(2), '99.76')
  assert.ok(autocorrelation(baseline, 10) > 0.3)
  const width = (block: number) => {
    const { lo, hi } = blockInterval(baseline, candidate, block)
    return hi - lo
  }
  assert.ok(width(100) > 2.5 * width(1), `${width(1)} ${width(100)}`)
})
