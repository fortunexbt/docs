import { useEffect, useRef, useState } from 'preact/hooks'
import { interlock, proof } from '../claims/interlock.ts'
import {
  allRules,
  apply,
  type Hazard,
  leverMoves,
  type Move,
  type Refusal,
  type RouteId,
  type Rules,
  refuse,
  route,
  routes,
  rules,
  type Section,
  type State,
  start,
  trainMoves,
} from '../engines/interlock.ts'
import { Block, n, Pick, Plate, press, type Shape, still, T } from './kit.tsx'

const what: Record<RouteId, string> = { a: 'W1 to E1', b: 'W1 to E2', c: 'W2 to E2', d: 'E1 to W1', e: 'E2 to W1', f: 'E2 to W2' }
const inWords = (m: Move): string =>
  m.kind === 'points'
    ? 'lever 1 throws the points'
    : m.kind === 'clear'
      ? `lever ${m.route} clears the signal ${what[m.route]}`
      : m.kind === 'restore'
        ? `lever ${m.route} goes back to stop`
        : m.kind === 'arrive'
          ? `train ${m.train + 1} arrives`
          : m.kind === 'pass'
            ? `train ${m.train + 1} accepts its signal`
            : `train ${m.train + 1} moves on`

/** Two tracks, one crossover, seven levers, and the rules that hold them. */
export function LeverFrame({ narrow }: Shape) {
  const [state, setState] = useState<State>(() => {
    // Opens part way through a working day: a train from E2 has the road across to W1.
    let s = start()
    for (const m of [{ kind: 'arrive', train: 2 }, { kind: 'arrive', train: 1 }, { kind: 'points' }, { kind: 'clear', route: 'e' }] as Move[]) s = apply(s, m).state
    return s
  })
  const [note, setNote] = useState<{ text: string; refusal?: Refusal; lever?: string }>({
    text: 'Lever e is pulled, so the crossover belongs to the train at E2. Try to pull anything else.',
  })
  const [hazard, setHazard] = useState<Hazard | null>(null)
  const timer = useRef(0)
  useEffect(() => () => clearInterval(timer.current), [])
  const without = interlock.without.at.value
  const on: Rules = without ? { ...allRules, [rules[without - 1]!]: false } : allRules
  const w = narrow ? 358 : 760

  const play = (m: Move, from = state) => {
    const { state: next, hazard: bad } = apply(from, m)
    setState(next)
    setHazard(bad)
    setNote({
      text: bad
        ? `${bad.kind === 'collision' ? 'Two trains meet in' : 'The points move under a train in'} section ${bad.at}.`
        : `${inWords(m)[0]!.toUpperCase()}${inWords(m).slice(1)}.`,
    })
    return next
  }
  const reset = () => {
    clearInterval(timer.current)
    setHazard(null)
    setState(start())
    setNote({ text: 'Three trains are due: at W1, at W2 and at E2.' })
  }
  const pull = (m: Move, lever: string) => {
    if (hazard) return
    const refusal = refuse(state, m, on)
    if (refusal) setNote({ text: `Lever ${lever} will not move: ${refusal.by}.`, refusal, lever })
    else play(m)
  }
  const accident = proof(without).accident
  const show = () => {
    clearInterval(timer.current)
    let s = start()
    setState(s)
    setHazard(null)
    const moves = [...accident!.moves]
    const next = () => {
      s = play(moves.shift()!, s)
      if (!moves.length) clearInterval(timer.current)
    }
    next()
    timer.current = window.setInterval(next, still() ? 1600 : 1100)
  }

  // The track plan.
  const [x0, x1, x2, x3] = narrow ? [6, 112, 246, 352] : [14, 240, 520, 746]
  const [up, down] = narrow ? [62, 142] : [70, 160]
  const place: Record<Section, [number, number]> = {
    W1: [(x0 + x1) / 2, up],
    W2: [(x0 + x1) / 2, down],
    P: [(x1 * 2 + x2) / 3, up],
    Q: [(x1 + x2 * 2) / 3, down],
    E1: [(x2 + x3) / 2, up],
    E2: [(x2 + x3) / 2, down],
  }
  const a = (x1 * 3 + x2) / 4
  const b = (x1 + x2 * 3) / 4
  const crossed = state.points === 'reverse'
  const signals: { of: Section; x: number; y: number; dir: 1 | -1 }[] = [
    { of: 'W1', x: x1 - 12, y: up, dir: 1 },
    { of: 'W2', x: x1 - 12, y: down, dir: 1 },
    { of: 'E1', x: x2 + 12, y: up, dir: -1 },
    { of: 'E2', x: x2 + 12, y: down, dir: -1 },
  ]
  const held = new Set(state.set.flatMap((id) => route(id).path))
  const free = new Set<string>(leverMoves(state, on).map((m) => ('route' in m ? m.route : '1')))
  const levers = [
    { id: '1', up: crossed, move: { kind: 'points' } as Move, label: 'points' },
    ...routes.map((r) => ({
      id: r.id as string,
      up: state.set.includes(r.id),
      move: { kind: state.set.includes(r.id) ? 'restore' : 'clear', route: r.id } as Move,
      label: what[r.id],
    })),
  ]
  const gap = narrow ? 49 : 104
  const lx = (i: number) => (narrow ? 30 : 68) + i * gap
  const ly = narrow ? 300 : 330
  const ahead = hazard ? [] : trainMoves(state, on)

  return (
    <>
      <Plate w={w} h={narrow ? 356 : 392} cls={hazard ? 'jolt' : ''} label={`Track plan. ${note.text}`}>
        {(['P', 'Q', 'W1', 'W2', 'E1', 'E2'] as const).map((s) => (
          <T key={s} x={place[s][0]} y={place[s][1] + (narrow ? 26 : 32)} at="middle" cls="s">
            {s}
          </T>
        ))}
        {[up, down].map((y) => (
          <g key={y}>
            <path class="rail" d={`M${x0} ${y}H${crossed ? (y === up ? a : b - 14) : x3}`} />
            {crossed && <path class="rail" d={`M${y === up ? a + 14 : b} ${y}H${x3}`} />}
          </g>
        ))}
        <path class={crossed ? 'rail' : 'thin'} d={`M${n(a)} ${up}L${n(b)} ${down}`} />
        {(['P', 'Q'] as const).map((s) => held.has(s) && <path key={s} class="held" d={`M${x1} ${place[s][1] + 11}H${x2}`} />)}
        <path class="line" d={`M${x1} ${up - 9}V${up + 9}M${x2} ${up - 9}V${up + 9}M${x1} ${down - 9}V${down + 9}M${x2} ${down - 9}V${down + 9}`} />
        {signals.map((s) => {
          const clear = state.set.some((id) => route(id).from === s.of)
          return (
            <g key={s.of} class="arm">
              <path class="line" d={`M${s.x} ${s.y - 4}V${s.y - 34}`} />
              <path class="blade" transform={`rotate(${clear ? -45 * s.dir : 0} ${s.x} ${s.y - 32})`} d={`M${s.x} ${s.y - 36}h${-22 * s.dir}v8h${22 * s.dir}z`} />
            </g>
          )
        })}
        {state.trains.map(
          (t, i) =>
            t.at && (
              <g key={i} class={`train ${hazard?.at === t.at ? 'hurt' : ''}`} style={`transform:translate(${n(place[t.at][0])}px,${place[t.at][1]}px)`}>
                <Block x={narrow ? -21 : -34} y={-15} w={narrow ? 42 : 68} h={18} d={14} tone={3} />
                <T x={0} y={-1.5} at="middle" cls="rev b">
                  {i + 1}
                </T>
              </g>
            ),
        )}
        <Block x={narrow ? 6 : 14} y={ly} w={narrow ? 340 : 722} h={18} d={26} tone={1} />
        {levers.map((l, i) => {
          const stuck = !free.has(l.id)
          return (
            <g
              key={l.id}
              class={`lever ${l.up ? 'pulled' : ''} ${stuck ? 'stuck' : ''} ${note.lever === l.id ? 'refused' : ''}`}
              role="switch"
              aria-checked={l.up}
              aria-label={`Lever ${l.id}, ${l.label}${stuck ? ', locked' : ''}`}
              {...press(() => pull(l.move, l.id))}
            >
              <rect class="reach" x={lx(i) - gap / 2} y={ly - 96} width={gap} height={130} />
              <g class="swing" style={`transform-origin:${lx(i)}px ${ly - 4}px`}>
                <path class="shaft" d={`M${lx(i)} ${ly - 4}V${ly - 66}`} />
                <circle class="grip" cx={lx(i)} cy={ly - 74} r="11" />
              </g>
              <T x={lx(i)} y={ly + 13.5} at="middle" cls="b">
                {l.id}
              </T>
              {!narrow && (
                <T x={lx(i)} y={ly + 38} at="middle" cls="s">
                  {l.label}
                </T>
              )}
            </g>
          )
        })}
      </Plate>
      <p class="readout" aria-live="polite">
        {note.text}
      </p>
      <div class="controls">
        <button type="button" disabled={!ahead.length} onClick={() => play(ahead[0]!)}>
          {ahead[0]
            ? `Let ${inWords(ahead[0]).replace(/ (arrives|accepts|moves).*/, '')} ${{ arrive: 'arrive', pass: 'accept its signal', advance: 'move on', points: '', clear: '', restore: '' }[ahead[0].kind]}`
            : 'No train can move'}
        </button>
        <button type="button" onClick={reset}>
          Clear the tracks
        </button>
        <button type="button" disabled={!accident} onClick={show}>
          {accident ? 'Play the shortest accident' : 'No accident to play'}
        </button>
      </div>
      <Pick p={interlock.without} label="Take a rule out" />
    </>
  )
}
