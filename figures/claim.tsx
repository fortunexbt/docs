/** A claim on the page: the sentence, the ruler that shows where it is true, and the red handle that tests it. */
import { signal } from '@preact/signals'
import { useEffect, useState } from 'preact/hooks'
import { assumed, type Claim, claims, current, explain, type Param, parts, settle, starts, steps, sweep } from '../claims/claim.ts'
import lock from '../claims/claims.lock.json' with { type: 'json' }
import { slider } from './kit.tsx'

const kept = lock as Record<string, { truth: Record<string, string> }>
const printed = (c: Claim, slot: string) => [...kept[c.id]!.truth[slot]!].map((t) => t === '1')

/** Dragging a number in a sentence: 5 pixels a step, or the whole range in about 300. */
function scrub(p: Param) {
  let from = 0
  let x0 = 0
  const reach = Math.max(1.5, Math.min(p.options ? 60 : 14, 300 / ((p.max - p.min) / p.step)))
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button) return
      const el = e.currentTarget as HTMLElement
      el.setPointerCapture(e.pointerId)
      from = p.at.value
      x0 = e.clientX
    },
    onPointerMove: (e: PointerEvent) => {
      if ((e.currentTarget as Element).hasPointerCapture(e.pointerId)) p.at.value = settle(p, from + Math.round((e.clientX - x0) / reach) * p.step)
    },
    onClick: (e: MouseEvent) => {
      if (p.options && Math.abs(e.clientX - x0) < 4) p.at.value = (p.at.value + 1) % p.options.length
    },
  }
}

/** Sweeps are cheap for most claims and slow for a few, so a new one is worked out only once the page is quiet. */
function useTruth(c: Claim, slot: string): boolean[] {
  const [truth, set] = useState(() => printed(c, slot))
  const others = Object.entries(assumed(c)).filter(([k]) => k !== slot)
  const key = others.map(([, p]) => p.at.value).join()
  const same = others.every(([, p]) => p.at.value === p.start)
  useEffect(() => {
    if (same) return set(printed(c, slot))
    const id = setTimeout(() => set(sweep(c, slot, current(c))), 60)
    return () => clearTimeout(id)
  }, [key])
  return truth
}

function Ruler({ c, slot }: { c: Claim; slot: string }) {
  const p = c.assume[slot]!
  const truth = useTruth(c, slot)
  const grid = steps(p)
  const size = grid.length
  // Each step owns an equal stretch, so a choice between three things is three stretches and the handle sits mid-stretch.
  const place = (i: number) => ((i + 0.5) / size) * 100
  const now = grid.indexOf(settle(p, p.at.value))
  const runs: { from: number; to: number; ok: boolean }[] = []
  for (const [i, ok] of truth.entries()) {
    const last = runs.at(-1)
    if (last?.ok === ok) last.to = i + 1
    else runs.push({ from: i, to: i + 1, ok })
  }
  const move = (e: PointerEvent) => {
    const box = (e.currentTarget as Element).getBoundingClientRect()
    p.at.value = grid[Math.max(0, Math.min(size - 1, Math.floor(((e.clientX - box.left) / box.width) * size)))]!
  }
  return (
    <div class="ruler">
      <div
        class="track"
        onPointerDown={(e) => {
          ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={(e) => (e.currentTarget as Element).hasPointerCapture(e.pointerId) && move(e)}
      >
        {runs.map((r) => (
          <i key={r.from} class={r.ok ? 'yes' : 'no'} style={`left:${(r.from / size) * 100}%;width:${((r.to - r.from) / size) * 100}%`} />
        ))}
        <b class="handle" style={`left:${place(now)}%`} {...(slider(p) as object)} />
      </div>
      <div class="ends">
        <span>{p.options ? '' : p.show(p.min)}</span>
        <output>{explain(p, truth, p.at.value)}</output>
        <span>{p.options ? '' : p.show(p.max)}</span>
      </div>
    </div>
  )
}

const copied = signal('')

export function Sentence({ id, big = false }: { id: string; big?: boolean }) {
  const c = claims.get(id)!
  const a = current(c)
  const r = c.work(a)
  const ok = c.holds(r, a)
  const slots = Object.keys(c.assume)
  const [slot, focus] = useState(slots[0]!)
  const moved = slots.some((k) => a[k] !== starts(c)[k])
  const back = () => {
    for (const p of Object.values(assumed(c))) p.at.value = p.start
  }
  const link = async () => {
    const at = slots.filter((k) => a[k] !== c.assume[k]!.start).map((k) => `${c.assume[k]!.id}=${a[k]}`)
    const url = `${location.origin}${location.pathname}#${id}?${at.join('&')}`
    history.replaceState(null, '', url)
    await navigator.clipboard?.writeText(url).catch(() => {})
    copied.value = id
    setTimeout(() => (copied.value = ''), 1600)
  }
  return (
    <div class={`claim ${big ? 'big' : ''} ${ok ? '' : 'broken'}`}>
      <p aria-live="polite">
        {parts(c, a, r).map((part, i, all) => {
          if (part.kind === 'assumption') {
            const p = c.assume[part.slot!]!
            return (
              <span
                key={i}
                role="slider"
                tabIndex={0}
                data-slot={part.slot}
                class={`grab ${slot === part.slot ? 'on' : ''}`}
                {...(slider(p) as object)}
                {...scrub(p)}
                onFocus={() => focus(part.slot!)}
                onPointerEnter={() => slots.length > 1 && focus(part.slot!)}
              >
                {part.text}
              </span>
            )
          }
          // A crossed-out ending gives its full stop to the correction that follows it.
          const last = !ok && i === all.length - 1 && !part.claimed
          const text = part.kind === 'computed' ? <span class="computed">{part.text}</span> : last ? part.text.replace(/\.$/, '') : part.text
          return part.claimed && !ok ? <s key={i}>{text}</s> : <span key={i}>{text}</span>
        })}
        {!ok && <em> {c.instead(r, a)}.</em>}
      </p>
      <Ruler key={slot} c={c} slot={slot} />
      <div class="after">
        {moved && (
          <>
            <button type="button" onClick={back}>
              Put it back
            </button>
            <button type="button" onClick={link}>
              {copied.value === id ? 'Link copied' : 'Copy a link to this'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
