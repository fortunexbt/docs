import { useRef, useState } from 'preact/hooks'
import { cells, cols, modes, rowsHigh, screen } from '../claims/cells.ts'
import { byteLength, type Screen, send } from '../engines/cells.ts'
import { drag, n, Pick, Plate, press, type Shape, slider, T, useFrames } from './kit.tsx'

/** Draws a screen of characters as shapes, so it looks the same whichever fonts you have. */
export function Glyphs({ s, mode, cw }: { s: Screen; mode: (typeof modes)[number]; cw: number }) {
  const ch = cw * 2
  if (mode === 'ascii')
    return (
      <g class="ascii" style={`font-size:${n(cw / 0.63)}px`}>
        {Array.from({ length: s.rows }, (_, r) => {
          const row = s.cells.slice(r * s.cols, (r + 1) * s.cols)
          const first = row.findIndex((c) => c.glyph !== ' ')
          if (first < 0) return null
          const line = row
            .map((c) => c.glyph)
            .join('')
            .trimEnd()
          return (
            <text key={r} x={n(first * cw)} y={n((r + 0.78) * ch)} textLength={n((line.length - first) * cw)} lengthAdjust="spacing">
              {line.slice(first)}
            </text>
          )
        })}
      </g>
    )
  if (mode === 'blocks') {
    const shades = new Map<number, string>()
    const put = (ink: number, x: number, y: number) => ink && shades.set(ink, `${shades.get(ink) ?? ''}M${n(x * cw)} ${n(y * cw)}h${n(cw + 0.3)}v${n(cw + 0.3)}h${n(-cw - 0.3)}z`)
    for (const [i, c] of s.cells.entries()) {
      const [x, y] = [i % s.cols, Math.floor(i / s.cols)]
      put(c.ink, x, 2 * y)
      put(c.paper, x, 2 * y + 1)
    }
    return (
      <g>
        {[...shades].map(([k, d]) => (
          <path key={k} class="shadeof" style={`--v:${Math.round((k / 15) * 100)}%`} d={d} />
        ))}
      </g>
    )
  }
  let d = ''
  for (const [i, c] of s.cells.entries()) {
    const code = c.glyph.charCodeAt(0) - 0x2800
    if (code <= 0) continue
    for (const [bit, dx, dy] of braille) if (code & (1 << bit)) d += `M${n(((i % s.cols) + dx) * cw)} ${n((Math.floor(i / s.cols) + dy) * ch)}h0`
  }
  return <path class="braille" style={`stroke-width:${n(cw * 0.42)}`} d={d} />
}
/** Bit, and where its dot sits in the cell. */
const braille = [
  [0, 0.27, 0.14],
  [1, 0.27, 0.38],
  [2, 0.27, 0.62],
  [3, 0.77, 0.14],
  [4, 0.77, 0.38],
  [5, 0.77, 0.62],
  [6, 0.27, 0.86],
  [7, 0.77, 0.86],
] as const

/** A cat made of 1,456 characters. Turn her. */
export function Cat({ narrow }: Shape) {
  const [held, hold] = useState(false)
  const mode = modes[cells.mode.at.value]!
  const turn = cells.turn.at.value
  const step = cells.spin.at.value
  const clock = useRef(0)
  const ref = useFrames((dt) => {
    clock.current += dt
    // Twenty new screens a second, which is what a terminal comfortably takes.
    if (held || clock.current < 0.05 || !step) return
    clock.current = 0
    cells.turn.at.value = ((turn + step + 180) % 360) - 180
  })
  const now = screen(mode, turn)
  const changed = byteLength(send(screen(mode, turn - step), now))
  const all = byteLength(send(null, now))
  const w = narrow ? 358 : 760
  const cw = narrow ? 5.6 : 7.4
  const [ox, oy] = narrow ? [(w - cols * cw) / 2, 10] : [16, 8]
  const high = rowsHigh * cw * 2
  const grab = useRef([0, 0])
  const [bx, by, bw] = narrow ? [14, high + 44, 330] : [cols * cw + 60, 120, 250]
  const h = narrow ? high + 122 : high + 18
  return (
    <div ref={ref}>
      <Plate w={w} h={h} label={`A cat drawn in ${cols} by ${rowsHigh} characters, turned ${turn} degrees`}>
        <g class="screen" transform={`translate(${n(ox)} ${oy})`}>
          <rect class="frame" x={-6} y={-6} width={cols * cw + 12} height={high + 12} />
          <Glyphs s={now} mode={mode} cw={cw} />
          <rect
            class="turner"
            x={-6}
            y={-6}
            width={cols * cw + 12}
            height={high + 12}
            {...slider(cells.turn)}
            {...drag(
              (px, _, first) => {
                if (first) {
                  grab.current = [px, cells.turn.at.value]
                  hold(true)
                }
                const to = grab.current[1]! + (px - grab.current[0]!) * (narrow ? 1 : 0.7)
                cells.turn.at.value = Math.round(((((to + 180) % 360) + 360) % 360) - 180)
              },
              () => hold(false),
            )}
          />
        </g>
        <T x={bx} y={by - 12}>
          Every cell
        </T>
        <T x={bx + bw} y={by - 12} at="end">
          {all.toLocaleString('en-GB')} bytes
        </T>
        <rect class="f1" x={bx} y={by - 4} width={bw} height={10} />
        <T x={bx} y={by + 34}>
          Only what changed
        </T>
        <T x={bx + bw} y={by + 34} at="end" cls="b">
          {changed.toLocaleString('en-GB')} bytes
        </T>
        <rect class="f3" x={bx} y={by + 42} width={n((bw * Math.min(all, changed)) / all)} height={10} />
      </Plate>
      <Pick p={cells.mode} label="Draw her with" />
    </div>
  )
}

const layout = [
  [0, 0, 0],
  [1, 0, 1],
  [2, 0, 2],
  [3, 1, 0],
  [4, 1, 1],
  [5, 1, 2],
  [6, 0, 3],
  [7, 1, 3],
] as const

/** One cell. Eight dots, one number. */
export function Cell({ narrow }: Shape) {
  const [code, set] = useState(0b01011011)
  const w = narrow ? 358 : 760
  const [ox, oy, r] = narrow ? [40, 30, 20] : [60, 26, 20]
  const tx = narrow ? 178 : 260
  const point = (0x2800 + code).toString(16).toUpperCase()
  return (
    <Plate w={w} h={250} label={`Braille character U+${point}`}>
      <rect class="frame" x={ox - 24} y={oy - 20} width={120} height={236} />
      {layout.map(([bit, cx, cy]) => {
        const on = Boolean(code & (1 << bit))
        const [px, py] = [ox + 12 + cx * 48, oy + 10 + cy * 54]
        return (
          <g key={bit} class="dot" role="switch" aria-checked={on} aria-label={`Dot ${bit + 1}, worth ${1 << bit}`} {...press(() => set(code ^ (1 << bit)))}>
            <circle class="reach" cx={px} cy={py} r="25" />
            <circle class={on ? 'grip' : 'hole'} cx={px} cy={py} r={r} />
            <T x={px} y={py + 4.5} at="middle" cls={on ? 'rev s' : 's'}>
              {1 << bit}
            </T>
          </g>
        )
      })}
      <T x={tx} y={58}>
        {layout
          .filter(([b]) => code & (1 << b))
          .map(([b]) => 1 << b)
          .sort((a, b) => a - b)
          .join(' + ') || 'nothing'}
      </T>
      <T x={tx} y={94} cls="h">
        = {code}
      </T>
      <T x={tx} y={140}>
        {narrow ? 'Character' : 'Added to hexadecimal 2800, that is character'}
      </T>
      <T x={tx} y={176} cls="h">
        U+{point}
      </T>
      <T x={tx} y={212}>
        {narrow ? 'three bytes of UTF-8' : 'which costs three bytes and carries eight dots'}
      </T>
    </Plate>
  )
}
