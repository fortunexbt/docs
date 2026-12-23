import { useState } from 'preact/hooks'
import { trials } from '../claims/attempts.ts'
import { once } from '../claims/tools.ts'
import { best, cutoff, falseAlarm, luck, universe } from '../engines/trials.ts'
import { Knob, n, Plate, path, type Shape, scale, T } from './kit.tsx'

const world = once((seed: number) => universe(400, 504, 252, {}, seed))

/** Four hundred made-up strategies, the best so far, and what it does the year after. */
export function Attempts({ narrow }: Shape) {
  const [seed, reseed] = useState(4)
  const u = world(seed)
  const count = trials.attempts.at.value
  const found = best(u, count)
  const w = narrow ? 358 : 760
  const x = scale(1, 400, narrow ? 30 : 40, narrow ? 340 : 480)
  const y = scale(-3.6, 4, 262, 14)
  let top = -9
  const steps: [number, number][] = []
  for (let i = 0; i < count; i++)
    if (u.seen[i]! > top) {
      if (steps.length) steps.push([x(i + 1), y(top)])
      top = u.seen[i]!
      steps.push([x(i + 1), y(top)])
    }
  steps.push([x(count), y(top)])
  const chosen = u.series[found.index]!
  const [px0, px1, py0, py1] = narrow ? [30, 340, 500, 340] : [540, 744, 262, 60]
  let sum = 0
  const walk = Array.from(chosen, (r) => (sum += r))
  const [lo, hi] = [Math.min(0, ...walk), Math.max(...walk)]
  const px = scale(0, 503, px0, px1)
  const py = scale(lo, hi, py0, py1)
  const line = walk.filter((_, i) => i % 3 === 0).map((v, i) => [px(i * 3), py(v)] as const)
  return (
    <>
      <Plate w={w} h={narrow ? 540 : 312} label={`The best of ${count} worthless strategies had a Sharpe ratio of ${found.seen.toFixed(2)}, then ${found.unseen.toFixed(2)}`}>
        <path class="line" d={`M${x(1)} 14V262H${x(400)}`} />
        {[-2, 0, 2].map((v) => (
          <T key={v} x={x(1) - 6} y={y(v) + 4} at="end" cls="s">
            {v}
          </T>
        ))}
        <path class="thin" d={`M${x(1)} ${n(y(0))}H${x(400)}`} />
        <path
          class="dots"
          d={u.seen
            .slice(0, count)
            .map((v, i) => `M${n(x(i + 1))} ${n(y(v))}h0`)
            .join('')}
        />
        <path
          class="dots faint"
          d={u.seen
            .slice(count)
            .map((v, i) => `M${n(x(count + i + 1))} ${n(y(v))}h0`)
            .join('')}
        />
        <path class="heavy" d={path(steps)} />
        <path class="line dash" d={path(Array.from({ length: 100 }, (_, i) => [x(1 + i * 4), y(luck(1 + i * 4, 252))] as const))} />
        <T x={x(400)} y={y(3.45) - 6} at="end" cls="s">
          best so far, and what luck predicts (dashed)
        </T>
        <circle class="spot" cx={n(x(found.index + 1))} cy={n(y(found.seen))} r="6" />
        <path class="line" d={`M${n(x(count))} ${n(y(-3.6))}V${n(y(3))}`} />
        <Knob p={trials.attempts} to={(v) => [x(v), 262]} from={(p) => 1 + ((p - x(1)) / (x(400) - x(1))) * 399} />
        <T x={x(400)} y={300} at="end" cls="s">
          attempts
        </T>
        <T x={px0} y={py1 - (narrow ? 18 : 28)} cls="b">
          Attempt {found.index + 1}, both years
        </T>
        <rect class="wash" x={n(px(252))} y={py1} width={n(px1 - px(252))} height={py0 - py1} />
        <path class="line" d={`M${px0} ${py1}V${py0}H${px1}`} />
        <path class="heavy" d={path(line)} />
        <T x={px0 + 6} y={py0 + 18} cls="s">
          seen: {found.seen.toFixed(2)}
        </T>
        <T x={px(252) + 6} y={py0 + 18} cls="s">
          unseen: {found.unseen.toFixed(2)}
        </T>
      </Plate>
      <div class="controls">
        <button type="button" onClick={() => reseed(seed + 1)}>
          Another 400 strategies
        </button>
      </div>
    </>
  )
}

/** The bar one attempt has to clear, against the number of attempts counted. */
export function Cutoff({ narrow }: Shape) {
  const w = narrow ? 358 : 760
  const x = scale(1, 100, narrow ? 52 : 70, narrow ? 340 : 730)
  const y = scale(0, 0.006, 230, 16)
  const c = trials.counted.at.value
  const curve = Array.from({ length: 100 }, (_, i) => i + 1).filter((k) => cutoff(k) < 0.006)
  return (
    <>
      <Plate w={w} h={286} label={`After ${c} attempts one must beat ${cutoff(c).toFixed(6)}`}>
        <path class="line" d={`M${x(1)} 16V230H${x(100)}`} />
        <path class="heavy" d={path(curve.map((k) => [x(k), y(cutoff(k))] as const))} />
        <path class="line dash" d={`M${x(1)} ${n(y(0.001))}H${x(100)}`} />
        <T x={x(1) - 6} y={y(0.001) + 4} at="end" cls="s">
          0.001
        </T>
        <T x={x(1) - 6} y={y(0.005) + 4} at="end" cls="s">
          0.005
        </T>
        <T x={x(100)} y={y(0.001) - 8} at="end" cls="s">
          the idea
        </T>
        <T x={x(narrow ? 22 : 14)} y={y(0.0042)} cls="s">
          the bar it has to get under
        </T>
        <path class="line" d={`M${n(x(c))} 230V${n(y(Math.min(0.006, cutoff(c))))}`} />
        <circle class="spot" cx={n(x(c))} cy={n(y(Math.min(0.006, cutoff(c))))} r="6" />
        <Knob p={trials.counted} to={(v) => [x(v), 230]} from={(p) => 1 + ((p - x(1)) / (x(100) - x(1))) * 99} />
        <T x={x(100)} y={270} at="end" cls="s">
          attempts counted
        </T>
      </Plate>
      <p class="readout">
        With {c} {c === 1 ? 'attempt' : 'attempts'} and no correction, the chance that at least one worthless idea passes a 5% test is {(100 * falseAlarm(c)).toFixed(0)}%.
      </p>
    </>
  )
}
