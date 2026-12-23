import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byClock, byTimer, drummer, late, match, score, wakes } from './beat.ts'
import { mean } from './rng.ts'

test('a busy page delays every timer note that falls inside it', () => {
  const notes = byTimer(16, 125, { from: 400, to: 700 })
  assert.equal(late(notes), 2)
  assert.deepEqual(
    notes.filter((n) => n.played > n.due).map((n) => n.played),
    [700, 700],
  )
})

test('the audio clock is never late while the window covers the wait', () => {
  for (let length = 0; length < 400; length += 7)
    for (const ahead of [50, 100, 200, 300])
      for (let from = 200; from < 330; from += 11) {
        const missed = late(byClock(24, 125, { from, to: from + length }, 25, ahead))
        // Enough: the longest gap between wake-ups is one timer interval plus the busy stretch.
        if (ahead >= length + 25) assert.equal(missed, 0, `busy ${length}, ahead ${ahead}`)
      }
  assert.ok(late(byClock(24, 125, { from: 200, to: 600 }, 25, 100)) > 0)
})

test('nothing plays early and order is kept', () => {
  const notes = byClock(24, 125, { from: 210, to: 640 }, 25, 80)
  for (const [i, n] of notes.entries()) {
    assert.ok(n.played >= n.due)
    if (i) assert.ok(n.played >= notes[i - 1]!.played)
  }
  assert.equal(wakes(5, { from: 0, to: 10 }), 10)
})

test('taps are matched to the nearest beat and strays are ignored', () => {
  assert.deepEqual(match([0, 500, 1000, 1500], [20, 480, 990, 1010, 3000]), [20, -20, -10, null])
})

test('the score recovers the faults it was given', () => {
  const s = score(drummer(16, -18, 1.5, 0))
  assert.ok(Math.abs(s.bias + 18) < 1e-9 && Math.abs(s.drift - 1.5) < 1e-9 && s.scatter < 1e-9)
  const many = Array.from({ length: 600 }, (_, i) => score(drummer(16, 12, -2, 9, i)))
  assert.ok(Math.abs(mean(many.map((m) => m.bias)) - 12) < 0.4)
  assert.ok(Math.abs(mean(many.map((m) => m.drift)) + 2) < 0.1)
  assert.ok(Math.abs(Math.sqrt(mean(many.map((m) => m.scatter ** 2))) - 9) < 0.4)
})
