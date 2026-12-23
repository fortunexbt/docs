import { signal } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import { beat } from '../claims/beat.ts'
import { byClock, byTimer, drummer, late, match, score } from '../engines/beat.ts'
import { Block, Knob, n, Plate, type Shape, scale, T } from './kit.tsx'

const gap = 125
const from = 990
const count = 24

/** Two ways to play the same bar while the page freezes. */
export function Freeze({ narrow }: Shape) {
  const [freeze, ahead] = [beat.freeze.at.value, beat.ahead.at.value]
  const busy = { from, to: from + freeze }
  const both = [byTimer(count, gap, busy), byClock(count, gap, busy, 25, ahead)]
  const w = narrow ? 358 : 760
  const [t0, t1] = narrow ? [600, 1750] : [300, 2300]
  const x = scale(t0, t1, narrow ? 10 : 20, narrow ? 348 : 740)
  const back = (px: number) => t0 + ((px - x(t0)) / (x(t1) - x(t0))) * (t1 - t0)
  const y = (k: number) => 88 + k * 96
  const busyNow = useRef(false)
  /** Really plays it, and really freezes the page by doing nothing useful for that long. */
  const hear = async (kind: 0 | 1) => {
    if (busyNow.current) return
    busyNow.current = true
    const ctx = new AudioContext()
    await ctx.resume()
    const zero = ctx.currentTime + 0.15
    const click = (at: number, i: number) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = i % 4 ? 660 : 990
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.4, at + 0.002)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07)
      o.connect(g).connect(ctx.destination)
      o.start(at)
      o.stop(at + 0.08)
    }
    const wall = performance.now() + 150
    if (kind === 0) for (let i = 0; i < count; i++) setTimeout(() => click(ctx.currentTime, i), wall + i * gap - performance.now())
    else {
      let next = 0
      const wake = () => {
        while (next < count && zero + (next * gap) / 1000 <= ctx.currentTime + ahead / 1000) {
          click(Math.max(ctx.currentTime, zero + (next * gap) / 1000), next)
          next++
        }
        if (next === count) clearInterval(timer)
      }
      const timer = setInterval(wake, 25)
      wake()
    }
    setTimeout(
      () => {
        const until = performance.now() + freeze
        while (performance.now() < until);
      },
      wall + from - performance.now(),
    )
    setTimeout(
      () => {
        busyNow.current = false
        ctx.close()
      },
      count * gap + 700 + freeze,
    )
  }
  return (
    <>
      <Plate w={w} h={280} label={`A freeze of ${freeze} ms makes ${late(both[0]!)} notes late by timer and ${late(both[1]!)} by audio clock`}>
        <rect class="hatched" x={n(x(from))} y={36} width={n(x(from + freeze) - x(from))} height={216} />
        <T x={x(from) - 6} y={26} at="end">
          Page freezes
        </T>
        <T x={x(from + freeze) + 18} y={26} cls="b">
          {freeze} ms
        </T>
        {both.map((notes, k) => (
          <g key={k}>
            <T x={narrow ? 10 : 20} y={y(k) - 26} cls="b over">
              {k ? 'Handed to the audio clock early' : 'Played by a timer'}
            </T>
            <path class="heavy" d={`M${x(t0)} ${y(k) + 24}H${x(t1)}`} />
            {notes
              .filter((o) => o.due >= t0 && o.played <= t1)
              .map((o) => (
                <g key={o.due}>
                  <path class="line" d={`M${n(x(o.due))} ${y(k) + 24}v10`} />
                  {o.played > o.due && <path class="thin" d={`M${n(x(o.due))} ${y(k) + 34}L${n(x(o.played))} ${y(k) + 24}`} />}
                  <Block x={x(o.played) - (narrow ? 5 : 7)} y={y(k)} w={narrow ? 10 : 14} h={22} d={10} tone={o.played > o.due ? 3 : 1} />
                </g>
              ))}
          </g>
        ))}
        <path class="line" d={`M${n(x(from - ahead))} ${y(1) + 46}H${n(x(from))}`} />
        <T x={x(from - ahead) - 10} y={y(1) + 76} cls="s over">
          Handed over {ahead} ms ahead
        </T>
        <Knob p={beat.freeze} to={(v) => [x(from + v), 38]} from={(px) => back(px) - from} />
        <Knob p={beat.ahead} to={(v) => [x(from - v), y(1) + 46]} from={(px) => from - back(px)} />
      </Plate>
      <div class="controls">
        <button type="button" onClick={() => hear(0)}>
          Hear the timer
        </button>
        <button type="button" onClick={() => hear(1)}>
          Hear the audio clock
        </button>
      </div>
    </>
  )
}

const taps = signal<(number | null)[] | null>(null)
const pulse = signal(-1)
const beats = 16
const spacing = 0.6

/** Tap along to sixteen clicks. */
export function Tap({ narrow }: Shape) {
  const made = drummer(16, beat.bias.at.value, 0, beat.scatter.at.value, beat.seed)
  const offsets = taps.value ?? made
  const s = score(offsets)
  const w = narrow ? 358 : 760
  const x = scale(0, 15, narrow ? 30 : 60, narrow ? 340 : 530)
  const y = scale(-90, 90, 30, 230)
  const doubt = (1.96 * s.scatter) / Math.sqrt(Math.max(1, s.n))
  const session = useRef<{ ctx: AudioContext; zero: number; hits: number[] } | null>(null)
  const go = async () => {
    if (session.current) return
    const ctx = new AudioContext()
    await ctx.resume()
    const zero = ctx.currentTime + 0.4
    session.current = { ctx, zero, hits: [] }
    taps.value = Array(beats).fill(null)
    for (let i = 0; i < beats + 4; i++) {
      const at = zero + i * spacing
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = i < 4 ? 520 : 880
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.4, at + 0.002)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06)
      o.connect(g).connect(ctx.destination)
      o.start(at)
      o.stop(at + 0.07)
      setTimeout(() => (pulse.value = i - 4), (at - ctx.currentTime) * 1000)
    }
    setTimeout(
      () => {
        const run = session.current!
        run.ctx.close()
        session.current = null
        pulse.value = -1
        if (run.hits.length < 6) taps.value = null
      },
      (0.4 + (beats + 4.6) * spacing) * 1000,
    )
  }
  const hit = () => {
    const run = session.current
    if (!run) return void go()
    // The clock runs ahead of the ear by the time sound takes to leave the machine.
    const heard = run.ctx.currentTime - (run.ctx.outputLatency || run.ctx.baseLatency || 0)
    run.hits.push((heard - run.zero) * 1000)
    taps.value = match(
      Array.from({ length: beats }, (_, i) => (i + 4) * spacing * 1000),
      run.hits,
    )
  }
  useEffect(() => () => void session.current?.ctx.close(), [])
  const running = pulse.value > -5 && session.current
  return (
    <>
      <Plate w={w} h={narrow ? 330 : 262} label={`Sixteen taps, ${Math.abs(s.bias).toFixed(0)} ms ${s.bias < 0 ? 'early' : 'late'} on average`}>
        <rect class="wash" x={x(0) - 14} y={n(y(s.bias - doubt))} width={x(15) - x(0) + 28} height={n(y(s.bias + doubt) - y(s.bias - doubt))} />
        <path class="line" d={`M${x(0) - 14} ${y(0)}H${x(15) + 14}`} />
        <path class="heavy" d={`M${x(0) - 14} ${n(y(s.bias - 7.5 * s.drift))}L${x(15) + 14} ${n(y(s.bias + 7.5 * s.drift))}`} />
        {offsets.map((o, i) => (
          <g key={i}>
            <path class={pulse.value === i ? 'heavy' : 'thin'} d={`M${n(x(i))} ${y(0) - 6}v12`} />
            {o !== null && <Block x={x(i) - 6} y={y(Math.max(-88, Math.min(88, o))) - 6} w={12} h={12} d={8} tone={3} />}
          </g>
        ))}
        <T x={x(0) - 14} y={20} cls="s">
          early
        </T>
        <T x={x(0) - 14} y={250} cls="s">
          late
        </T>
        {[
          [`${Math.abs(s.bias).toFixed(0)} ms ${s.bias < 0 ? 'early' : 'late'}`, `on average, give or take ${doubt.toFixed(0)}`],
          [`${Math.abs(s.drift).toFixed(1)} ms a beat`, s.drift < 0 ? 'speeding up' : 'slowing down'],
          [`${s.scatter.toFixed(0)} ms`, 'of scatter once both are removed'],
        ].map(([a, b], i) => (
          <g key={i}>
            <T x={narrow ? 16 + i * 116 : 570} y={narrow ? 286 : 62 + i * 68} cls="b">
              {a}
            </T>
            <T x={narrow ? 16 + i * 116 : 570} y={narrow ? 306 : 82 + i * 68} cls="s">
              {narrow ? ['average', 'drift', 'scatter'][i] : b}
            </T>
          </g>
        ))}
      </Plate>
      <button
        type="button"
        class="pad"
        onPointerDown={hit}
        onKeyDown={(e) => {
          if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return
          e.preventDefault()
          hit()
        }}
      >
        {running ? (pulse.value < 0 ? 'Listen' : 'Tap') : 'Start, then tap here on every beat after the first four'}
      </button>
      <p class="readout">{taps.value ? 'These are your taps.' : 'These sixteen taps are made up, by a drummer with a known lean and scatter. Yours replace them.'}</p>
    </>
  )
}
