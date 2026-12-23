import { useMemo, useState } from 'preact/hooks'
import { rings, served } from '../claims/rings.ts'
import { clear, market } from '../engines/rings.ts'
import { Drum, Knob, n, Plate, path, press, type Shape, scale, T } from './kit.tsx'

const traders = 9
/** Nine traders, what each would accept, and the best set of rings. Click one to make it fail. */
export function Rings({ narrow }: Shape) {
  const [seed, reseed] = useState(105)
  const [failed, fail] = useState(-1)
  const longest = rings.longest.at.value
  const m = useMemo(() => market(traders, rings.taste.at.value, seed), [seed, rings.taste.at.value])
  const best = useMemo(() => clear(m, longest), [m, longest])
  const w = narrow ? 358 : 760
  const [cx, cy, r] = narrow ? [179, 176, 138] : [270, 178, 140]
  const spot = (i: number): [number, number] => {
    const a = (i / traders) * 2 * Math.PI - Math.PI / 2
    return [cx + r * Math.cos(a) * (narrow ? 1 : 1.5), cy + r * Math.sin(a)]
  }
  const arrow = (i: number, j: number): string => {
    // j's lot goes to i, bowed towards the middle so that a pair shows as two lines.
    const [ax, ay] = spot(j)
    const [bx, by] = spot(i)
    const l = Math.hypot(bx - ax, by - ay)
    const [ux, uy] = [(bx - ax) / l, (by - ay) / l]
    const [mx, my] = [(ax + bx) / 2 - uy * 16, (ay + by) / 2 + ux * 16]
    const [ex, ey] = [bx - ux * 24, by - uy * 24]
    const [sx, sy] = [ax + ux * 21, ay + uy * 21]
    const back = Math.atan2(ey - my, ex - mx)
    const tip = [2.7, -2.7].map((d) => `M${n(ex)} ${n(ey)}L${n(ex + 9 * Math.cos(back + d))} ${n(ey + 9 * Math.sin(back + d))}`).join('')
    return `M${n(sx)} ${n(sy)}Q${n(mx)} ${n(my)} ${n(ex)} ${n(ey)}${tip}`
  }
  const inRing = best.rings.flatMap((g) => g.map((a, i) => ({ to: a, from: g[(i + 1) % g.length]!, broken: g.includes(failed) })))
  const happy = new Set(best.rings.filter((g) => !g.includes(failed)).flat())
  const [kx, ky, kw] = narrow ? [30, 378, 298] : [570, 96, 150]
  const place = scale(2, 8, kx, kx + kw)
  return (
    <>
      <Plate w={w} h={narrow ? 420 : 356} label={`${happy.size} of ${traders} traders served in ${best.rings.length} rings`}>
        <path class="thin" d={m.wants.flatMap((ws, i) => ws.map((j) => arrow(i, j))).join('')} />
        {inRing.map((e) => (
          <path key={`${e.from}-${e.to}`} class={e.broken ? 'heavy dash' : 'heavy'} d={arrow(e.to, e.from)} />
        ))}
        {Array.from({ length: traders }, (_, i) => {
          const [px, py] = spot(i)
          return (
            <g
              key={i}
              class="pickable"
              role="button"
              aria-pressed={failed === i}
              aria-label={`Trader ${i + 1}, ${happy.has(i) ? 'served' : 'not served'}`}
              {...press(() => fail(failed === i ? -1 : i))}
            >
              <circle class="reach" cx={n(px)} cy={n(py)} r="24" />
              <Drum cx={px} cy={py} r={17} d={14} tone={happy.has(i) ? 3 : 0} />
              <T x={px} y={py + 5} at="middle" cls={happy.has(i) ? 'rev b' : ''}>
                {failed === i ? 'x' : i + 1}
              </T>
            </g>
          )
        })}
        <T x={narrow ? kx : kx} y={ky - 24}>
          Longest ring: {longest}
        </T>
        <path class="line" d={`M${kx} ${ky}H${kx + kw}`} />
        {[2, 3, 4, 5, 6, 7, 8].map((v) => (
          <path key={v} class="thin" d={`M${n(place(v))} ${ky}v7`} />
        ))}
        <Knob p={rings.longest} to={(v) => [place(v), ky]} from={(px) => 2 + ((px - kx) / kw) * 6} />
        {!narrow && (
          <g>
            <T x={kx} y={164} cls="h">
              {happy.size} of {traders}
            </T>
            <T x={kx} y={186}>
              traders get a lot
            </T>
            <T x={kx} y={206}>
              they wanted, in {best.rings.length}
            </T>
            <T x={kx} y={226}>
              {best.rings.length === 1 ? 'ring' : 'rings'}
            </T>
          </g>
        )}
      </Plate>
      <p class="readout">
        {failed < 0
          ? 'Click a trader to have them fail to deliver.'
          : best.rings.some((g) => g.includes(failed))
            ? `Trader ${failed + 1} fails, and everyone in that ring goes home with nothing.`
            : `Trader ${failed + 1} was in no ring, so nothing changes.`}
      </p>
      <div class="controls">
        <button
          type="button"
          onClick={() => {
            fail(-1)
            reseed(seed + 1)
          }}
        >
          Another market
        </button>
      </div>
    </>
  )
}

/** What a longer ring is worth once traders can fail. */
export function Failure({ narrow }: Shape) {
  const f = rings.fail.at.value
  const w = narrow ? 358 : 760
  const x = scale(2, 9, narrow ? 44 : 60, narrow ? 330 : 700)
  const y = scale(0, 0.62, 236, 16)
  const line = (p: number) => Array.from({ length: 8 }, (_, i) => [x(i + 2), y(served(0.2, i + 2, p))] as const)
  const knob = scale(0, 0.4, narrow ? 34 : 60, narrow ? 324 : 700)
  const now = line(f)
  return (
    <Plate w={w} h={340} label={`Share served by longest ring allowed when ${Math.round(f * 100)}% of traders fail`}>
      <path class="line" d={`M${x(2) - 16} 16V236H${x(9)}`} />
      {[0.2, 0.4, 0.6].map((v) => (
        <g key={v}>
          <path class="thin" d={`M${x(2) - 16} ${n(y(v))}H${x(9)}`} />
          <T x={x(2) - 20} y={y(v) + 4} at="end" cls="s">
            {Math.round(v * 100)}%
          </T>
        </g>
      ))}
      <path class="line dash" d={path(line(0))} />
      <T x={x(9)} y={y(served(0.2, 9, 0)) - 10} at="end" cls="s">
        if everyone delivers
      </T>
      <path class="heavy" d={path(now)} />
      {now.map(([px, py], i) => (
        <g key={i}>
          <circle class={i === 1 ? 'spot' : 'ring'} cx={n(px)} cy={n(py)} r="5" />
          <T x={px} y={254} at="middle" cls="s">
            {i === 7 ? '9' : i + 2}
          </T>
        </g>
      ))}
      <T x={x(9)} y={274} at="end" cls="s">
        longest ring allowed
      </T>
      <path class="line" d={`M${knob(0)} 314H${knob(0.4)}`} />
      <T x={knob(0)} y={292} cls="s">
        {Math.round(f * 100)}% fail to deliver
      </T>
      <Knob p={rings.fail} to={(v) => [knob(v), 314]} from={(px) => ((px - knob(0)) / (knob(0.4) - knob(0))) * 0.4} />
    </Plate>
  )
}
