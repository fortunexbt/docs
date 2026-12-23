import { useMemo, useState } from 'preact/hooks'
import { lineRates, output, queue, stepNames } from '../claims/queue.ts'
import { kingman, levels, line, station } from '../engines/queue.ts'
import { Block, Drum, Knob, n, Pick, Plate, path, type Shape, scale, T, useFrames } from './kit.tsx'

const jobs = 700

/** One person, one line of work, and the curve that says how long the line gets. */
export function Queue({ narrow, cover = false }: Shape & { cover?: boolean }) {
  const load = queue.load.at.value
  const cv = queue.cv.at.value
  const day = useMemo(() => station({ jobs, load, arrivalCv: cv, serviceCv: cv, seed: 5 }), [load, cv])
  // Time is kept as a place in the day, so a change of load carries on from the same job. It opens on an ordinary stretch.
  const [now, setNow] = useState(0.38)
  const end = day.at(-1)!.arrive
  const ref = useFrames((dt) => setNow((v) => (v + (dt * 1.6) / end) % 1))
  const t = now * end
  const waiting = day.filter((j) => j.arrive <= t && t < j.start)
  const working = day.find((j) => j.start <= t && t < j.end)
  const w = narrow ? 358 : cover ? 1180 : 760
  const [size, gap] = narrow ? [22, 28] : cover ? [42, 54] : [30, 38]
  const bench = narrow ? 300 : cover ? 1050 : 650
  const base = narrow ? 92 : cover ? 176 : 130
  const room = Math.floor((bench - size * 2 - 24) / gap)
  const over = Math.max(0, waiting.length - room)
  const done = working ? (t - working.start) / (working.end - working.start) : 0
  const cy0 = base + (narrow ? 210 : 220)
  const cy1 = base + 62
  const x = scale(0.3, 0.98, narrow ? 34 : 50, narrow ? 340 : w - 30)
  const y = scale(0, 50, cy0, cy1)
  const wait = Math.min(50, kingman(load, cv, cv))
  const curve = Array.from({ length: 69 }, (_, i) => 0.3 + i * 0.01).flatMap((v) => (kingman(v, cv, cv) <= 50 ? [[x(v), y(kingman(v, cv, cv))] as const] : []))
  const h = cover ? base + (narrow ? 34 : 40) : cy0 + 40
  return (
    <div ref={ref}>
      <Plate w={w} h={h} cls={cover ? 'wide' : ''} label={`${waiting.length} jobs waiting for one person who is busy ${Math.round(load * 100)}% of the time`}>
        <path class="heavy" d={`M0 ${base}H${w}`} />
        {Array.from({ length: Math.min(waiting.length, room) }, (_, i) => (
          <Block key={i} x={bench - size - 24 - (i + 1) * gap} y={base - size} w={size} h={size} d={size * 0.55} tone={i % 3 === 0 ? 1 : 0} />
        ))}
        {over > 0 && (
          <T x={6} y={base - size - (narrow ? 22 : 30)} cls="b">
            and {over} more
          </T>
        )}
        <Block x={bench - size * 0.4} y={base - size * 0.55} w={size * 1.9} h={size * 0.55} d={size * 0.8} tone={2} />
        {working && <Block x={bench} y={base - size * 1.55} w={size} h={size * (1 - 0.86 * done)} d={size * 0.55} tone={1} />}
        <g class="worker" transform={`translate(${bench + size * 0.95} ${base - size * 2.5}) scale(${size / 30})`}>
          <path class="solid2" d="M4 18C4 6 30 6 30 18V52H4Z" />
          <Drum cx={17} cy={-8} r={10} d={9} tone={0} />
          <path class="heavy" d={`M8 24L${-8 - 6 * Math.sin(t * 9)} ${36 + 4 * Math.cos(t * 9)}`} />
        </g>
        {cover && (
          <T x={0} y={base + (narrow ? 24 : 30)}>
            {waiting.length === 1 ? '1 job' : `${waiting.length} jobs`} waiting now. The average is {(load * kingman(load, cv, cv)).toFixed(1)}.
          </T>
        )}
        {!cover && (
          <g>
            <path class="line" d={`M${x(0.3)} ${cy1 - 6}V${cy0}H${x(0.98)}`} />
            {[10, 25, 50].map((v) => (
              <g key={v}>
                <path class="thin" d={`M${x(0.3)} ${n(y(v))}H${x(0.98)}`} />
                <T x={x(0.3) - 6} y={y(v) + 4} at="end" cls="s">
                  {v}
                </T>
              </g>
            ))}
            <T x={x(0.3) + 8} y={cy1 + 18} cls="s">
              average wait, in jobs
            </T>
            <path class="heavy" d={path(curve)} />
            <path class="line dash" d={`M${n(x(load))} ${cy0}V${n(y(wait))}`} />
            <Knob p={queue.load} axis="xy" to={(v) => [x(v), y(Math.min(50, kingman(v, cv, cv)))]} from={(px) => 0.3 + ((px - x(0.3)) / (x(0.98) - x(0.3))) * 0.68} />
            <T x={x(0.3)} y={cy0 + 24} cls="s">
              busy 30% of the time
            </T>
            <T x={x(0.98)} y={cy0 + 24} at="end" cls="s">
              98%
            </T>
          </g>
        )}
      </Plate>
    </div>
  )
}

/** Three steps in a row, one of which sets the pace. */
export function Line({ narrow }: Shape) {
  const widened = queue.widen.at.value
  const made = useMemo(
    () =>
      line(
        lineRates.map((rate, k) => ({ rate: k === widened ? rate * 1.5 : rate })),
        { jobs: 160, arrivalRate: 1.3, cv: 0.5 },
      ),
    [widened],
  )
  const [t, setT] = useState(74)
  const ref = useFrames((dt) => setT((v) => (v + dt * 3) % 118))
  const piles = levels(made, t)
  const w = narrow ? 358 : 760
  const step = narrow ? 118 : 246
  const base = 168
  const before = output(widened, 1)
  const after = output(widened, 1.5)
  const bar = scale(0, 1.4, narrow ? 10 : 150, narrow ? 340 : 740)
  return (
    <div ref={ref}>
      <Plate w={w} h={narrow ? 312 : 290} label={`Three steps with ${piles.join(', ')} jobs at each`}>
        <path class="heavy" d={`M0 ${base}H${w}`} />
        {stepNames.map((name, k) => {
          const x0 = 10 + k * step
          const wide = k === widened
          const mw = narrow ? 34 : 64
          const mh = wide ? 78 : 52
          const shown = Math.min(30, piles[k]!)
          const s = narrow ? 11 : 17
          const across = narrow ? 5 : 6
          return (
            <g key={name}>
              {Array.from({ length: shown }, (_, i) => (
                <Block
                  key={i}
                  x={x0 + (across - 1 - (i % across)) * (s + (narrow ? 1.5 : 4))}
                  y={base - (Math.floor(i / across) + 1) * (s + (narrow ? 1.5 : 4)) + 2}
                  w={s}
                  h={s - 1}
                  d={7}
                  tone={i % 2 ? 0 : 1}
                />
              ))}
              <Block x={x0 + (narrow ? 70 : 142)} y={base - mh} w={mw} h={mh} d={22} tone={wide ? 3 : 2} />
              <T x={x0 + (narrow ? 0 : 0)} y={base + 22} cls="b">
                {name}
              </T>
              <T x={x0} y={base + 40} cls="s">
                {piles[k]} here
              </T>
            </g>
          )
        })}
        {[
          ['before', before],
          ['after', after],
        ].map(([label, v], i) => (
          <g key={label as string}>
            <T x={10} y={narrow ? 236 + i * 40 : 242 + i * 26}>
              {label === 'before' ? 'As built' : `Faster ${stepNames[widened]}`}
            </T>
            <rect class={i ? 'f3' : 'f1'} x={bar(0)} y={(narrow ? 242 : 230) + i * (narrow ? 40 : 26)} width={n(bar(v as number) - bar(0))} height={14} />
            <T x={bar(v as number) + 8} y={(narrow ? 254 : 242) + i * (narrow ? 40 : 26)} cls="s">
              {(v as number).toFixed(2)} jobs
            </T>
          </g>
        ))}
      </Plate>
      <Pick p={queue.widen} label="Make one step half as fast again" />
    </div>
  )
}
