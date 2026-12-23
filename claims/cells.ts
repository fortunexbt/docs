import cat from '../data/cat.json' with { type: 'json' }
import { byteLength, dotShape, dots, draw, encode, type Mode, send } from '../engines/cells.ts'
import { choice, claim, param } from './claim.ts'
import { once } from './tools.ts'

export const cells = {
  turn: param('cells.turn', 'the turn', 35, { min: -180, max: 180, step: 1, show: (v) => `${v}°` }),
  spin: param('cells.spin', 'the turn per frame', 1, { min: 0, max: 12, step: 0.5, show: (v) => `${v}°` }),
  mode: choice('cells.mode', 'the characters', ['letters', 'half blocks', 'Braille'], 2),
}
export const modes: readonly Mode[] = ['ascii', 'blocks', 'braille']
export const cols = 56
export const rowsHigh = 26
/** Built by scripts/cat.ts. */
export const points = Float32Array.from(
  Int8Array.from(atob(cat), (c) => c.charCodeAt(0)),
  (v, i) => v / (i % 7 < 3 ? 100 : 127),
)
export const screen = once((mode: Mode, turn: number) => {
  const [dx, dy] = dots[mode]
  return encode(draw(points, cols * dx, rowsHigh * dy, (turn * Math.PI) / 180, dotShape(mode)), mode)
})
claim({
  id: 'cells.bytes',
  chapter: 12,
  assume: { spin: cells.spin },
  work: ({ spin }) => {
    let changed = 0
    let all = 0
    for (let k = 0; k < 4; k++) {
      const [a, b] = [screen('braille', 20 + k * 40), screen('braille', 20 + k * 40 + spin)]
      changed += byteLength(send(a, b))
      all += byteLength(send(null, b))
    }
    return { changed: changed / 4, all: all / 4 }
  },
  print: { changed: (r) => r.changed.toFixed(0), all: (r) => r.all.toFixed(0) },
  say: 'If the cat turns {spin} a frame, sending only the cells that changed takes [changed] bytes on average instead of [all], <less than half>.',
  holds: (r) => r.changed < r.all / 2,
  instead: () => 'more than half',
})
