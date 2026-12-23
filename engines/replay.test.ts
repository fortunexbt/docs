import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cosine, demo, fly, parting, sine } from './replay.ts'

const base = fly(demo, { fps: 60, fixed: true })

test('a fixed tick gives the same flight to the last bit at any frame rate', () => {
  for (const fps of [24, 30, 59.94, 75, 144, 240])
    for (const wobble of [0, 0.4, 0.9]) assert.deepEqual(fly(demo, { fps, wobble, fixed: true }).prints, base.prints, `${fps} fps, wobble ${wobble}`)
})

test('the flight is pinned, so a change to the physics cannot slip in quietly', () => {
  assert.equal(base.prints.at(-1), PINNED)
})
const PINNED = 1573310807

test('stepping by the frame time gives a different flight on a different machine', () => {
  const a = fly(demo, { fps: 60, fixed: false })
  const b = fly(demo, { fps: 144, fixed: false })
  assert.notEqual(parting(a.prints, b.prints), -1)
  const [p, q] = [a.points.at(-1)!, b.points.at(-1)!]
  assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 0.05, `${Math.hypot(p.x - q.x, p.y - q.y)}`)
})

test('sharing the generator with the sparks breaks the replay even with a fixed tick', () => {
  const a = fly(demo, { fps: 60, fixed: true, shared: true })
  const b = fly(demo, { fps: 144, fixed: true, shared: true })
  assert.notEqual(parting(a.prints, b.prints), -1)
  assert.deepEqual(fly(demo, { fps: 60, fixed: true, shared: true }).prints, a.prints)
})

test('bisection finds the first different print', () => {
  assert.equal(parting([1, 2, 3, 4], [1, 2, 3, 4]), -1)
  for (let i = 0; i < 9; i++)
    assert.equal(
      parting(
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        Array.from({ length: 9 }, (_, k) => (k >= i ? 1 : 0)),
      ),
      i,
    )
})

test('one changed input changes the ending and nothing before it', () => {
  const other = fly(
    demo.map((i) => (i.at === 6.4 ? { ...i, at: 6.5 } : i)),
    { fps: 60, fixed: true },
  )
  assert.equal(parting(base.prints, other.prints), 65)
})

test('the table sine is close to the real one', () => {
  for (let i = 0; i < 4000; i++) {
    const t = i / 1300 - 1.4
    assert.ok(Math.abs(sine(t) - Math.sin(t * 2 * Math.PI)) < 4e-7)
    assert.ok(Math.abs(cosine(t) - Math.cos(t * 2 * Math.PI)) < 4e-7)
  }
})
