import { useState } from 'preact/hooks'
import { chain, forgeries, ledger } from '../claims/chain.ts'
import { bitsChanged, build, edit, extendsHead, hashEntry, head, relink, verify, zero } from '../engines/chain.ts'
import { Block, Knob, n, Pick, Plate, path, type Shape, scale, T } from './kit.tsx'

const honest = build(ledger)
const slip = head(honest)

/** Six entries, each holding the hash of the one before, and a forger. */
export function Journal({ narrow }: Shape) {
  const forger = chain.forger.at.value
  const amount = chain.amount.at.value
  const changed = amount !== ledger[2]!.amount
  const edited = changed ? edit(honest, 2, { amount }) : honest
  const found = forger === 2 ? honest.slice(0, 3) : forger === 1 && changed ? relink(edited, 2) : edited
  const fault = verify(found)
  const kept = extendsHead(found, slip)
  const w = narrow ? 358 : 760
  const [cols, bw, bh, px, py] = narrow ? [2, 146, 108, 172, 144] : [3, 214, 108, 250, 146]
  const spot = (i: number): [number, number] => {
    const r = Math.floor(i / cols)
    const c = r % 2 ? cols - 1 - (i % cols) : i % cols
    return [8 + c * px, 22 + r * py]
  }
  const h = 22 + Math.ceil(6 / cols) * py + 58
  const track = scale(chain.amount.min, chain.amount.max, spot(2)[0] + 14, spot(2)[0] + bw - 14)
  return (
    <>
      <Plate
        w={w}
        h={h}
        label={`A journal of six entries. ${fault ? `Entry ${fault.at + 1} contradicts its hash.` : 'Every hash agrees.'} ${kept ? '' : 'The hash kept by the reader does not match.'}`}
      >
        {Array.from({ length: 5 }, (_, i) => {
          if (i + 1 >= found.length) return null
          const [ax, ay] = spot(i)
          const [bx, by] = spot(i + 1)
          const broken = fault && fault.at === i && fault.why === 'contents'
          const side = ay === by
          const [mx, my] = side ? [(Math.min(ax, bx) + bw + Math.max(ax, bx)) / 2, ay + bh / 2] : [ax + bw / 2, ay + bh + (py - bh) / 2]
          return (
            <g key={i} class={`link ${broken ? 'snapped' : ''}`} transform={`rotate(${side ? 0 : 90} ${n(mx)} ${n(my)})`}>
              <rect x={mx - 26} y={my - 7} width={30} height={14} rx={7} />
              <rect x={mx - 4 + (broken ? 8 : 0)} y={my - 7 + (broken ? 9 : 0)} width={30} height={14} rx={7} />
            </g>
          )
        })}
        {ledger.map((_, i) => {
          const e = found[i]
          const [bx, by] = spot(i)
          if (!e) return <Block key={i} x={bx} y={by} w={bw} h={bh} ghost />
          const bad = fault?.at === i
          const rebuilt = e.hash !== honest[i]!.hash
          return (
            <g key={i}>
              <Block x={bx} y={by} w={bw} h={bh} d={16} tone={bad ? 2 : 0} />
              <T x={bx + 12} y={by + 21} cls="b">
                {e.seq}
              </T>
              <T x={bx + 26} y={by + 21} cls="s">
                {narrow ? e.text.replace(/, to.*| t,.*/, '') : e.text}
              </T>
              <T x={bx + 12} y={by + 44} cls="b">
                {e.amount.toLocaleString('en-GB')}
              </T>
              <T x={bx + 12} y={by + bh - 10} cls={`m ${rebuilt ? 'b' : ''}`}>
                {e.hash.slice(0, narrow ? 12 : 20)}
              </T>
            </g>
          )
        })}
        {forger !== 2 && (
          <g>
            <path class="line" d={`M${n(track(chain.amount.min))} ${spot(2)[1] + 64}H${n(track(chain.amount.max))}`} />
            <Knob
              p={chain.amount}
              to={(v) => [track(v), spot(2)[1] + 64]}
              from={(x) => chain.amount.min + ((x - track(chain.amount.min)) / (track(chain.amount.max) - track(chain.amount.min))) * (chain.amount.max - chain.amount.min)}
            />
          </g>
        )}
        <path class="thin" d={`M8 ${h - 44}H${w - 8}`} />
        <T x={8} y={h - 20}>
          {narrow ? 'Hash kept' : 'The last hash, kept somewhere else'}
        </T>
        <T x={narrow ? 84 : 262} y={h - 20} cls="m">
          {slip.hash.slice(0, narrow ? 12 : 20)}
        </T>
        <T x={w - 8} y={h - 20} at="end" cls="b">
          {kept ? 'matches' : 'does not match'}
        </T>
      </Plate>
      <p class="readout" aria-live="polite">
        <span>
          {fault
            ? `Reading the journal finds it: entry ${fault.at + 1} no longer gives its own hash.`
            : `Reading the journal finds nothing wrong${kept ? '.' : ', and it is wrong.'}`}
        </span>
      </p>
      <Pick p={chain.forger} label="The forger" />
    </>
  )
}
export { forgeries }

const entry = { seq: 1, text: 'Wheat', amount: 9120 }

/** 256 output bits, and how far one changed digit has spread through them. */
export function Avalanche({ narrow }: Shape) {
  const [digit, setDigit] = useState(1)
  const bits = (rounds: number) => bitsChanged(hashEntry(entry, zero, rounds), hashEntry({ ...entry, amount: 9120 + digit }, zero, rounds))
  const rounds = chain.rounds.at.value
  const now = bits(rounds)
  const w = narrow ? 358 : 760
  const size = narrow ? 20 : 17
  const [gx, gy] = narrow ? [19, 10] : [8, 10]
  const [cx0, cx1, cy0, cy1] = narrow ? [40, 344, 550, 370] : [360, 740, 250, 30]
  const x = scale(1, 64, cx0, cx1)
  const y = scale(0, 160, cy0, cy1)
  const curve = Array.from({ length: 64 }, (_, i) => [x(i + 1), y(bits(i + 1).filter(Boolean).length)] as const)
  return (
    <>
      <Plate w={w} h={narrow ? 590 : 292} label={`${now.filter(Boolean).length} of 256 bits differ after ${rounds} rounds`}>
        {now.map((b, i) => (
          <rect key={i} class={b ? 'f3' : 'f0 hair'} x={gx + (i % 16) * size} y={gy + Math.floor(i / 16) * size} width={size - 3} height={size - 3} />
        ))}
        <path class="line" d={`M${cx0} ${cy1}V${cy0}H${cx1}`} />
        <path class="thin dash" d={`M${cx0} ${n(y(128))}H${cx1}`} />
        <T x={cx1} y={y(128) + 34} at="end" cls="s">
          half of the 256 bits
        </T>
        <path class="heavy" d={path(curve)} />
        <T x={cx0} y={cy0 + 34} cls="s">
          1 round
        </T>
        <T x={cx1} y={cy0 + 34} at="end" cls="s">
          64 rounds
        </T>
        <Knob p={chain.rounds} to={(v) => [x(v), cy0]} from={(px) => 1 + ((px - cx0) / (cx1 - cx0)) * 63} />
        <circle class="spot" cx={n(x(rounds))} cy={n(curve[rounds - 1]![1])} r="5" />
      </Plate>
      <p class="readout">
        9,120 and {(9120 + digit).toLocaleString('en-GB')} differ in {now.filter(Boolean).length} of 256 bits after {rounds} {rounds === 1 ? 'round' : 'rounds'}.
      </p>
      <div class="controls">
        <button type="button" onClick={() => setDigit((digit % 9) + 1)}>
          Change the digit
        </button>
      </div>
    </>
  )
}
