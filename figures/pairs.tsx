import { signal } from '@preact/signals'
import { flights } from '../claims/data.ts'
import { estimate, pairs, resampled } from '../claims/pairs.ts'
import { autocorrelation, driftAt, fps, measure, order, type Schedule, schedules } from '../engines/pairs.ts'
import { Block, Knob, n, Plate, path, press, type Shape, scale, T } from './kit.tsx'

const chosen = signal<Schedule>('AABB')
const names: Record<Schedule, string> = { AABB: 'All A, then all B', ABAB: 'A B A B', ABBA: 'A B B A', ABBABAAB: 'A B B A B A A B' }

/** A machine that slows down, and four orders in which to run the same sixteen measurements. */
export function Drift({ narrow }: Shape) {
  const [slope, bend] = [pairs.slope.at.value, pairs.bend.at.value]
  const w = narrow ? 358 : 760
  const x = scale(0, 1, narrow ? 22 : 40, narrow ? 330 : 720)
  const y = scale(15, 20, 206, 14)
  const d = { slope, bend }
  const runs = measure(order(chosen.value), 16, pairs.effect, d)
  const curve = Array.from({ length: 41 }, (_, i) => [x(i / 40), y(16 + driftAt(d, i / 40))] as const)
  const top = 252
  const row = narrow ? 62 : 46
  const zero = narrow ? 190 : 560
  const e = scale(-1.2, 1.2, zero - (narrow ? 160 : 176), zero + (narrow ? 160 : 176))
  return (
    <Plate w={w} h={top + 4 * row + 36} label={`A machine that slows by ${slope} ms with a bend of ${bend} ms`}>
      <path class="thin" d={`M${x(0)} 206H${x(1)}`} />
      <T x={x(0)} y={222} cls="s">
        first run
      </T>
      <T x={x(1)} y={222} at="end" cls="s">
        sixteenth run
      </T>
      <path class="line dash" d={path(curve)} />
      {runs.map((r, i) => (
        <g key={i}>
          <path class="thin" d={`M${n(x(r.x))} 206V${n(y(r.ms))}`} />
          <Block x={x(r.x) - (narrow ? 7 : 11)} y={y(r.ms) - 8} w={narrow ? 14 : 22} h={16} d={9} tone={r.arm === 'A' ? 0 : 3} />
          {!narrow && (
            <T x={x(r.x)} y={y(r.ms) + 5} at="middle" cls={r.arm === 'A' ? 's' : 's rev'}>
              {r.arm}
            </T>
          )}
        </g>
      ))}
      <path class="thin" d={`M${n(x(0.5))} ${n(y(16 + driftAt(d, 0.5)))}v-34M${n(x(1))} ${n(y(16 + slope))}V${n(Math.max(16, y(16 + slope) - 34))}`} />
      <Knob p={pairs.bend} axis="y" to={() => [x(0.5), y(16 + driftAt(d, 0.5)) - 34]} from={(_, py) => 16 + slope / 2 - (15 + ((py + 34 - 206) / (14 - 206)) * 5)} />
      <Knob p={pairs.slope} axis="y" to={() => [x(1), Math.max(16, y(16 + slope) - 34)]} from={(_, py) => 15 + ((py + 34 - 206) / (14 - 206)) * 5 - 16} />
      <path class="line" d={`M${n(e(pairs.effect))} ${top - 10}V${top + 4 * row - 4}`} />
      <path class="thin dash" d={`M${n(e(0))} ${top - 10}V${top + 4 * row - 4}`} />
      <T x={e(pairs.effect) + 4} y={top + 4 * row + 14} at="end" cls="s b">
        truth
      </T>
      <T x={e(0) - 4} y={top + 4 * row + 14} cls="s">
        no difference
      </T>
      {schedules.map((s, k) => {
        const v = estimate(s, slope, bend)
        const yy = top + k * row
        const on = chosen.value === s
        return (
          <g
            key={s}
            class={`pickable ${on ? 'on' : ''}`}
            role="button"
            aria-pressed={on}
            aria-label={`Order ${names[s]}`}
            {...press(() => {
              chosen.value = s
            })}
          >
            <rect class="reach" x={0} y={yy - 8} width={w} height={row} />
            <T x={narrow ? 8 : 40} y={yy + 14} cls={on ? 'b u' : ''}>
              {names[s]}
            </T>
            <T x={narrow ? w - 8 : 360} y={yy + 14} at="end" cls={Math.abs(v - pairs.effect) < 0.005 ? '' : 'b'}>
              {`${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)} ms`}
            </T>
            <path class="heavy" d={`M${n(e(pairs.effect))} ${yy + (narrow ? 34 : 10)}H${n(Math.max(e(-1.2), Math.min(e(1.2), e(v))))}`} />
            <circle class="spot" cx={n(Math.max(e(-1.2), Math.min(e(1.2), e(v))))} cy={yy + (narrow ? 34 : 10)} r="6" />
          </g>
        )
      })}
    </Plate>
  )
}

/** Each column of the trace shows the fastest and slowest of the frames behind it. */
const trace = (xs: readonly number[], w: number, x0: number, y: (v: number) => number) => {
  const size = Math.ceil(xs.length / w)
  let out = ''
  for (let i = 0; i < w; i++) {
    const part = xs.slice(i * size, (i + 1) * size)
    if (!part.length) break
    out += `M${x0 + i} ${n(y(Math.max(...part)))}V${n(y(Math.min(...part)) + 0.6)}`
  }
  return out
}

/** Two real flights, and how the size of the resampled block changes the answer. */
export function Flights({ narrow }: Shape) {
  const w = narrow ? 358 : 760
  const [x0, x1] = narrow ? [10, 348] : [20, 740]
  const ya = scale(6, 23, 96, 8)
  const yb = scale(6, 23, 206, 118)
  const grid = Array.from({ length: 25 }, (_, i) => 1 + i * 5)
  const bx = scale(1, 121, x0 + 20, x1 - 20)
  const by = scale(-6, 2, 420, 262)
  const now = pairs.block.at.value
  const r = resampled(now)
  return (
    <>
      <Plate w={w} h={458} label={`Frame times of two flights, and the interval at a block of ${now} frames`}>
        <path class="trace" d={trace(flights.baseline, x1 - x0, x0, ya)} />
        <path class="trace" d={trace(flights.candidate, x1 - x0, x0, yb)} />
        <T x={x0} y={112} cls="s">
          Flight A, {fps(flights.baseline).toFixed(1)} FPS on average
        </T>
        <T x={x0} y={222} cls="s">
          Flight B, {fps(flights.candidate).toFixed(1)} FPS on average
        </T>
        <path class="line" d={`M${bx(1) - 16} ${n(by(0))}H${bx(121) + 16}`} />
        <T x={bx(121) + 16} y={by(0) - 8} at="end" cls="s">
          no difference
        </T>
        {grid.map((g) => {
          const i = resampled(g)
          return <path key={g} class={g === now ? 'thick' : 'line'} d={`M${n(bx(g))} ${n(by(i.lo))}V${n(by(i.hi))}`} />
        })}
        <T x={bx(1) - 16} y={452} cls="s">
          1 frame at a time
        </T>
        <T x={bx(121) + 16} y={452} at="end" cls="s">
          121 at a time
        </T>
        <Knob p={pairs.block} to={(v) => [bx(v), 428]} from={(px) => 1 + ((px - bx(1)) / (bx(121) - bx(1))) * 120} />
      </Plate>
      <p class="readout">
        Blocks of {now}: B minus A lies between {r.lo.toFixed(1)} and {r.hi.toFixed(1)} FPS. Neighbouring frames in flight A are{' '}
        {(100 * autocorrelation(flights.baseline, 1)).toFixed(0)}% alike.
      </p>
    </>
  )
}
