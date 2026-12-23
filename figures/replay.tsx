import { useState } from 'preact/hooks'
import { flight, replay } from '../claims/replay.ts'
import { parting, suns } from '../engines/replay.ts'
import { Drum, Knob, n, Pick, Plate, path, type Shape, scale, T, useFrames } from './kit.tsx'

/** The recorded flight, and the same controls played back on another machine. */
export function Replay({ narrow }: Shape) {
  const [method, sparks, fps] = [replay.method.at.value, replay.sparks.at.value, replay.fps.at.value]
  const a = flight(60, method, sparks)
  const b = flight(fps, method, sparks)
  const split = parting(a.prints, b.prints)
  const last = a.points.length - 1
  const [at, setAt] = useState(74)
  const ref = useFrames((dt) => setAt((v) => (v + dt * 12 > last ? 0 : v + dt * 12)))
  const i = Math.floor(at)
  const j = Math.floor(at * 4)
  const w = narrow ? 358 : 760
  const h = narrow ? 210 : 400
  const x = scale(-1.22, 1.22, 6, w - 6)
  const y = scale(-0.64, 0.64, h - 6, 6)
  const tail = (f: typeof a) => path(f.trail.slice(0, j + 1).map((p) => [x(p.x), y(p.y)] as const))
  const ship = (f: typeof a) => {
    const [p, q] = [f.trail[j]!, f.trail[Math.max(0, j - 2)]!]
    return `translate(${n(x(p.x))} ${n(y(p.y))}) rotate(${n((Math.atan2(y(p.y) - y(q.y), x(p.x) - x(q.x)) * 180) / Math.PI)})`
  }
  const strip = scale(0, last + 1, 8, w - 8)
  const knob = scale(24, 240, narrow ? 30 : 150, narrow ? 330 : 700)
  const ky = h + (narrow ? 132 : 116)
  return (
    <div ref={ref}>
      <Plate w={w} h={ky + 28} label={split < 0 ? 'The two flights are identical to the last bit' : `The two flights part after ${(split / 10).toFixed(1)} seconds`}>
        <rect class="frame" x={2} y={2} width={w - 4} height={h - 4} />
        {suns.map((s) => (
          <Drum key={s.x} cx={x(s.x)} cy={y(s.y)} r={Math.sqrt(s.mass) * (narrow ? 38 : 78)} d={narrow ? 9 : 18} tone={2} />
        ))}
        <path class="thin" d={path(a.trail.map((p) => [x(p.x), y(p.y)] as const))} />
        <path class="thick soft" d={tail(a)} />
        <path class="line" d={tail(b)} />
        <path class="ship open" transform={ship(a)} d="M14 0L-10 9L-5 0L-10 -9Z" />
        <path class="ship" transform={ship(b)} d="M9 0L-7 6L-3 0L-7 -6Z" />
        <T x={8} y={h + 24}>
          {narrow ? 'Fingerprints' : 'A fingerprint of every bit of the ship, ten times a second'}
        </T>
        <T x={w - 8} y={h + 24} at="end" cls="b">
          {split < 0 ? 'all 121 match' : `part at ${(split / 10).toFixed(1)} s`}
        </T>
        {a.prints.map((p, k) => {
          const ok = p === b.prints[k]
          return (
            <rect
              key={k}
              class={k > i ? 'f0 hair' : ok ? 'f1 hair' : 'f3'}
              x={n(strip(k))}
              y={h + 34}
              width={n(strip(1) - strip(0) - (narrow ? 0.6 : 1.4))}
              height={ok ? 16 : 24}
            />
          )
        })}
        <T x={8} y={narrow ? ky - 26 : ky + 5}>
          {narrow ? `Recorded at 60 FPS, played back at ${fps}` : `Played at ${fps} FPS`}
        </T>
        <path class="line" d={`M${knob(24)} ${ky}H${knob(240)}`} />
        <Knob p={replay.fps} to={(v) => [knob(v), ky]} from={(px) => 24 + ((px - knob(24)) / (knob(240) - knob(24))) * 216} />
      </Plate>
      <div class="picks">
        <Pick p={replay.method} label="Physics advances by" />
        <Pick p={replay.sparks} label="Sparks roll" />
      </div>
    </div>
  )
}
