import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byteLength, cat, dotShape, dots, draw, encode, type Mode, receive, send, skin, text } from './cells.ts'

const points = skin(9000)
const frame = (mode: Mode, turn: number, cols = 44, rows = 20) => encode(draw(points, cols * dots[mode][0], rows * dots[mode][1], turn, dotShape(mode)), mode)

test('every sampled point lies on the cat and every normal is a unit vector', () => {
  for (let i = 0; i < points.length; i += 7) {
    assert.ok(Math.abs(cat([points[i]!, points[i + 1]!, points[i + 2]!])) < 0.01)
    assert.ok(Math.abs(Math.hypot(points[i + 3]!, points[i + 4]!, points[i + 5]!) - 1) < 1e-3)
  }
})

test('Braille dots land in the right bits', () => {
  // One lit dot at a time, bright enough to beat any dither threshold.
  const order = [0x01, 0x08, 0x02, 0x10, 0x04, 0x20, 0x40, 0x80]
  for (const [i, code] of order.entries()) {
    const light = new Float32Array(8).fill(-1)
    light[i] = 1
    assert.equal(encode({ width: 2, height: 4, light }, 'braille').cells[0]!.glyph.codePointAt(0), 0x2800 + code)
  }
})

test('what is sent is what is seen, in every mode, frame after frame', () => {
  for (const mode of ['ascii', 'blocks', 'braille'] as const) {
    let before = frame(mode, 0)
    assert.deepEqual(receive({ ...before, cells: before.cells.map(() => ({ glyph: '?', ink: 0, paper: 0 })) }, send(null, before)), before)
    for (let k = 1; k < 12; k++) {
      const after = frame(mode, k * 0.07)
      assert.deepEqual(receive(before, send(before, after)), after)
      before = after
    }
  }
})

test('sending only the changes costs less, and nothing when nothing moved', () => {
  const [a, b] = [frame('braille', 0), frame('braille', 0.03)]
  assert.equal(send(a, a), '')
  assert.ok(byteLength(send(a, b)) < byteLength(send(null, b)))
  assert.equal(byteLength(send(a, b)), Buffer.byteLength(send(a, b)))
})

test('she keeps her proportions in every mode', () => {
  const shape = (mode: Mode) => {
    const lines = text(frame(mode, 0, 60, 26))
      .split('\n')
      .filter((l) => l.trim() && l.replaceAll('\u2800', ' ').trim())
    const width = Math.max(...lines.map((l) => l.trimEnd().length)) - Math.min(...lines.map((l) => l.search(/\S/)))
    return width / (2 * lines.length)
  }
  const [a, b, c] = [shape('ascii'), shape('blocks'), shape('braille')]
  assert.ok(Math.max(a, b, c) / Math.min(a, b, c) < 1.2, `${a} ${b} ${c}`)
})
