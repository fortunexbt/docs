import { useState } from 'preact/hooks'
import type { Param } from '../claims/claim.ts'
import { agentRuns } from '../claims/data.ts'
import { stop } from '../claims/stop.ts'
import { type Design, escaped, plan, processTable, run, signal } from '../engines/stop.ts'
import { Block, Knob, n, Plate, press, type Shape, scale, T } from './kit.tsx'

const names: Record<Design, string> = {
  once: 'Looks once, at the start',
  checkpoint: 'Looks before every step',
  commit: 'Looks again while holding a lock',
  generation: 'Lock, and counts the stops',
}

/** One call under several designs, and one press. With `clear`, the stop is lifted again a moment later. */
function Rows({ narrow, shown, stopAt, clear }: Shape & { shown: readonly Design[]; stopAt: Param; clear?: Param }) {
  const w = narrow ? 358 : 760
  const x = narrow ? scale(0, 618, 14, 336) : scale(0, 618, 236, 736)
  const back = (px: number) => ((px - x(0)) / (x(618) - x(0))) * 618
  const row = narrow ? 84 : 86
  const top = 66
  const press = stopAt.at.value
  const reset = clear ? press + clear.at.value : Number.POSITIVE_INFINITY
  const p = plan(6, 100, stop.gap.at.value, stop.effect)
  const h = top + shown.length * row + 14
  return (
    <Plate w={w} h={h} label={`A call of six steps, stopped at ${press} ms${clear ? ` and cleared at ${reset} ms` : ''}`}>
      <T x={Math.min(x(press), w - 70)} y={16} at="middle" cls="b">
        Stop
      </T>
      {clear && (
        <g>
          <T x={Math.min(w - 20, Math.max(x(reset), x(press) + 40))} y={16} at="middle">
            Clear
          </T>
          <path class="line dash" d={`M${n(x(reset))} 30V${h - 8}`} />
        </g>
      )}
      <path class="line" d={`M${n(x(press))} 30V${h - 8}`} />
      {shown.map((d, k) => {
        const o = run(p, d, press, reset)
        const base = top + k * row + (narrow ? 50 : 40)
        const out = escaped(o)
        return (
          <g key={d}>
            <T x={narrow ? 14 : 0} y={narrow ? base - 34 : base - 4} cls="over">
              {narrow && d === 'commit' ? 'Looks, holding a lock' : names[d]}
            </T>
            <T x={narrow ? w - 14 : 0} y={narrow ? base - 34 : base + 14} at={narrow ? 'end' : 'start'} cls={out ? 'b over' : 'over'}>
              {out ? `${out} got through` : 'nothing got through'}
            </T>
            <path class="heavy" d={`M${n(x(0))} ${base + 14}H${n(x(618))}`} />
            {p.steps.map((s, i) => {
              const e = o.effects.find((f) => f.step === i)
              const loose = e && e.fate !== 'before'
              const seen = d !== 'once' || i === 0
              const alive = o.halted === null || s.check <= o.halted
              return (
                <g key={i}>
                  {seen && alive && <circle class="look" cx={n(x(s.check))} cy={base + 14} r="3.6" />}
                  <Block x={x(s.start)} y={loose ? base - 14 : base - 6} w={x(s.end) - x(s.start)} h={20} d={loose ? 16 : 11} tone={loose ? 3 : 1} ghost={!e} />
                  {loose && <path class="thin" d={`M${n(x(s.start))} ${base + 14}V${base + 6}M${n(x(s.end))} ${base + 14}V${base + 6}`} />}
                </g>
              )
            })}
            {o.acknowledged > press && (
              <g>
                <path class="line" d={`M${n(x(press))} ${base + 24}H${n(x(o.acknowledged))}`} />
                <T x={x(o.acknowledged) + 5} y={base + 30} cls="s over">
                  stop() waits
                </T>
              </g>
            )}
          </g>
        )
      })}
      {clear && <Knob p={clear} to={(v) => [x(press + v), 34]} from={(px) => back(px) - press} />}
      <Knob p={stopAt} to={(v) => [x(v), 34]} from={back} />
    </Plate>
  )
}
export const Call = ({ narrow }: Shape) => <Rows narrow={narrow} shown={['once', 'checkpoint', 'commit']} stopAt={stop.press} />
export const Cleared = ({ narrow }: Shape) => <Rows narrow={narrow} shown={['commit', 'generation']} stopAt={stop.again} clear={stop.reset} />

const table = processTable(11)
const verdicts = { right: 'the process you meant', wrong: 'a stranger', gone: 'nothing, the number is free', refused: 'nobody, because the start time has changed' }

/** A number looked up, and used later. */
export function Processes({ narrow }: Shape) {
  const [chosen, choose] = useState(2)
  const w = narrow ? 358 : 760
  const x = narrow ? scale(0, 1000, 42, 348) : scale(0, 1000, 60, 748)
  const target = table[chosen]!
  const look = target.start + 12
  const act = look + stop.wait.at.value
  const plain = signal(table, target.pid, look, act, false)!
  const careful = signal(table, target.pid, look, act, true)!
  const y = (pid: number) => 58 + pid * 25
  return (
    <>
      <Plate w={w} h={300} label={`Process numbers reused over one second. Looked up at ${look} ms and signalled at ${act} ms, the signal reaches ${verdicts[plain.verdict]}.`}>
        <T x={x(look)} y={16} at="middle">
          Look
        </T>
        <T x={Math.max(x(act), x(look) + 46)} y={16} at="middle" cls="b">
          Kill
        </T>
        <path class="line dash" d={`M${n(x(look))} 24V284`} />
        <path class="line" d={`M${n(x(act))} 40V284`} />
        {Array.from({ length: 9 }, (_, pid) => (
          <g key={pid}>
            <T x={narrow ? 6 : 22} y={y(pid) + 13} cls="over">
              {410 + pid}
            </T>
            <path class="thin" d={`M${n(x(0))} ${y(pid) + 16}H${n(x(1000))}`} />
          </g>
        ))}
        {table
          .filter((p) => p.start < 990)
          .map((p) => {
            const mine = p === target
            const hit = plain.hit === p && !mine
            return (
              <g key={p.start} role="button" class="pickable" aria-label={`Process ${410 + p.pid}, started at ${p.start} ms`} {...press(() => choose(table.indexOf(p)))}>
                <Block x={x(p.start)} y={y(p.pid) + 1} w={x(Math.min(1000, p.end)) - x(p.start)} h={14} d={7} tone={mine ? 2 : hit ? 3 : 0} />
              </g>
            )
          })}
        <Knob p={stop.wait} to={(v) => [x(look + v), 36]} from={(px) => ((px - x(0)) / (x(1000) - x(0))) * 1000 - look} />
      </Plate>
      <p class="readout">
        <span>By number alone, the signal reaches {verdicts[plain.verdict]}.</span>
        <span>Checking the start time first, it reaches {verdicts[careful.verdict]}.</span>
      </p>
    </>
  )
}

/** Five recorded runs, lined up on the moment a tool was refused. */
export function Agent({ narrow }: Shape) {
  const w = narrow ? 358 : 760
  const x = narrow ? scale(-150, 1000, 14, 344) : scale(-150, 1000, 100, 736)
  const grace = stop.grace.at.value
  return (
    <Plate w={w} h={narrow ? 330 : 280} label="Calls made after a refusal, in five recorded runs">
      <T x={x(0)} y={16} at="middle">
        Refused
      </T>
      <path class="line" d={`M${n(x(0))} 24V${narrow ? 320 : 270}`} />
      <rect class="wash" x={n(x(0))} y={46} width={n(x(grace) - x(0))} height={narrow ? 274 : 224} />
      {agentRuns.map((calls, i) => {
        const refused = calls.find((c) => c.fate === 'refused')!.ms
        const y = narrow ? 70 + i * 52 : 66 + i * 42
        return (
          <g key={i}>
            <T x={narrow ? 6 : 8} y={y + 11}>
              Run {i + 1}
            </T>
            <path class="thin" d={`M${n(x(0))} ${y + 16}H${n(x(1000))}`} />
            {calls
              .filter((c) => c.fate === 'after')
              .map((c, j) => (
                <g key={c.ms}>
                  <Block x={x(c.ms - refused) - 7} y={y} w={14} h={16} d={9} tone={c.ms - refused > grace ? 3 : 0} />
                  <T
                    x={x(c.ms - refused) + (narrow ? (x(c.ms - refused) > 230 ? 8 : -7) : x(c.ms - refused) > 600 ? -12 : 14)}
                    y={narrow ? (j % 2 ? y + 31 : y - 8) : y + 12}
                    at={x(c.ms - refused) > (narrow ? 230 : 600) ? 'end' : 'start'}
                    cls="s"
                  >
                    {c.tool === 'send_money' ? 'send money' : 'change a payment'}
                  </T>
                </g>
              ))}
          </g>
        )
      })}
      <Knob p={stop.grace} to={(v) => [x(v), 36]} from={(px) => ((px - x(0)) / (x(1000) - x(0))) * 1000} />
    </Plate>
  )
}
