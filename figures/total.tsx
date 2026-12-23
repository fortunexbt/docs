import { useState } from 'preact/hooks'
import { wiki } from '../claims/data.ts'
import { byLuck, sumOf, total } from '../claims/total.ts'
import { add, type Exact, read, suspects, write } from '../engines/table.ts'
import { Block, Knob, n, Plate, path, type Shape, scale, T } from './kit.tsx'

/** The Senators column, added row by row. */
export function Senators({ narrow }: Shape) {
  const rows = wiki['204_246'].slice(1)
  const take = total.rows.at.value
  const got = sumOf(take)
  const w = narrow ? 358 : 760
  const y = (i: number) => 34 + i * 30
  const col = narrow ? 128 : 250
  const [sx, sw] = narrow ? [186, 128] : [420, 230]
  const unit = 296 / 72
  let stacked = 0
  return (
    <Plate w={w} h={372} label={`The first ${take} rows add up to ${write(got)}`}>
      <T x={8} y={18} cls="b">
        Department
      </T>
      <T x={col} y={18} at="end" cls="b">
        Senators
      </T>
      {rows.map((r, i) => (
        <g key={r[0]} class={i < take ? '' : 'off'}>
          <T x={8} y={y(i) + 20}>
            {r[0]}
          </T>
          <T x={col} y={y(i) + 20} at="end">
            {r[5]}
          </T>
          <path class="thin" d={`M8 ${y(i) + 30}H${col + 14}`} />
        </g>
      ))}
      <path class="line" d={`M${col + 14} ${y(0)}h12V${y(take)}h-12`} />
      <path class="line" d={`M${sx - 14} 334H${sx + sw + 34}`} />
      {rows.slice(0, take).map((r, i) => {
        const v = Number(r[5])
        const top = 334 - (stacked + v) * unit
        stacked += v
        const last = i === rows.length - 1
        return (
          <g key={r[0]}>
            <Block x={sx} y={top} w={sw} h={v * unit} d={26} tone={last ? 3 : i % 2 ? 1 : 0} />
            {last && (
              <T x={sx + sw / 2} y={top + (v * unit) / 2 + 5} at="middle" cls="rev b">
                {narrow ? 'the row Total' : 'the row called Total'}
              </T>
            )}
          </g>
        )
      })}
      <T x={sx + sw / 2} y={360} at="middle" cls="b">
        {write(got)}
      </T>
      <Knob p={total.rows} axis="y" to={(v) => [col + 26, y(v)]} from={(_, py) => (py - 34) / 30} />
    </Plate>
  )
}

const tables = [
  { id: '204_246', column: 5, name: 'Seats in Bolivia' },
  { id: '204_957', column: 6, name: 'A football career' },
  { id: '204_223', column: 1, name: 'A council' },
] as const

/** The rule on three real tables: one clean, one with an odd label, one whose published total is wrong. */
export function Rule({ narrow }: Shape) {
  const [which, pick] = useState(1)
  const t = tables[which]!
  const [head, ...rows] = wiki[t.id]
  const found = suspects(rows, t.column)
  const rest = add(rows.flatMap((r, i): Exact[] => (found.some((s) => s.row === i) ? [] : [read(r[t.column] ?? '')!].filter(Boolean))))
  const w = narrow ? 358 : 760
  const [name, value, why] = narrow ? [8, 218, 232] : [120, 420, 450]
  return (
    <>
      <fieldset class="pick">
        <legend>Table</legend>
        {tables.map((o, i) => (
          <button type="button" key={o.id} aria-pressed={i === which} onClick={() => pick(i)}>
            {o.name}
          </button>
        ))}
      </fieldset>
      <Plate w={w} h={52 + rows.length * 28} label={`${t.name}: ${found.length} suspect rows`}>
        <T x={name} y={18} cls="b">
          {head![0]}
        </T>
        <T x={value} y={18} at="end" cls="b">
          {head![t.column]!.replace('Previous council', 'Seats')}
        </T>
        {rows.map((r, i) => {
          const s = found.find((f) => f.row === i)
          const y = 30 + i * 28
          return (
            <g key={i}>
              {s && <Block x={name - 6} y={y + 2} w={value - name + 16} h={24} d={10} tone={2} />}
              <path class="thin" d={`M${name - 6} ${y + 28}H${value + 10}`} />
              <T x={name} y={y + 19}>
                {narrow ? r[0]!.replace('British National Party', 'BNP').replace('Socialist Alternative', 'Socialist Alt.') : r[0]}
              </T>
              <T x={value} y={y + 19} at="end">
                {r[t.column]}
              </T>
              {s && (
                <T x={why + (narrow ? 2 : 0)} y={y + 19} cls="b">
                  {s.evidence.map((e) => (e === 'label' ? 'says Total' : narrow ? 'sums the rest' : 'equals the sum of the rest')).join(narrow ? ', ' : ' and ')}
                </T>
              )}
            </g>
          )
        })}
      </Plate>
      <p class="readout">
        Without the flagged row the column adds up to {write(rest)}. The flagged row says {rows[found[0]!.row]![t.column]}.
      </p>
    </>
  )
}

/** How often random numbers pass the sum test. */
export function Luck({ narrow }: Shape) {
  const w = narrow ? 358 : 760
  const x = scale(2, 60, narrow ? 40 : 60, narrow ? 330 : 620)
  const back = (px: number) => 2 + ((px - x(2)) / (x(60) - x(2))) * 58
  const y = scale(0, 0.035, 250, 20)
  const now = total.size.at.value
  const lines = [4, 6, 10, 16]
  return (
    <>
      <Plate w={w} h={300} label="Chance that random rows pass the sum test">
        <path class="line" d={`M${x(2)} 20V250H${x(60)}`} />
        {[0.01, 0.02, 0.03].map((v) => (
          <g key={v}>
            <path class="thin" d={`M${x(2)} ${n(y(v))}H${x(60)}`} />
            <T x={x(2) - 6} y={y(v) + 4} at="end" cls="s">
              {`${v * 100}%`}
            </T>
          </g>
        ))}
        {lines.map((rows, k) => (
          <g key={rows}>
            <path class={k ? 'line' : 'heavy'} d={path(Array.from({ length: 59 }, (_, i) => [x(i + 2), y(byLuck(rows, i + 2))] as const))} />
            {(!narrow || k < 2) && (
              <T
                x={narrow ? x(60) : x(60) + 8}
                y={y(byLuck(rows, 60)) + (narrow ? -8 : 4) - (k === 1 && !narrow ? 4 : 0) + (k === 3 ? 7 : 0)}
                at={narrow ? 'end' : 'start'}
                cls="s"
              >
                {rows} rows
              </T>
            )}
          </g>
        ))}
        <path class="line dash" d={`M${n(x(now))} 250V${n(y(byLuck(4, now)))}`} />
        <circle class="spot" cx={n(x(now))} cy={n(y(byLuck(4, now)))} r="5" />
        <Knob p={total.size} to={(v) => [x(v), 250]} from={back} />
        <T x={x(60)} y={286} at="end" cls="s">
          largest value in the column
        </T>
      </Plate>
      <p class="readout">
        Whole numbers up to {now}: four rows pass by luck {(100 * byLuck(4, now)).toFixed(2)}% of the time, sixteen rows {(100 * byLuck(16, now)).toFixed(3)}%.
      </p>
    </>
  )
}
