/**
 * One hand for every drawing in the manual: cabinet projection, two line weights, flat tints and one hatch.
 * Red means the reader can move it, and nothing else is ever red.
 */
import '@preact/signals'
import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { type Param, settle } from '../claims/claim.ts'

export type Shape = { narrow: boolean }
type Kids = { children?: ComponentChildren }

export const n = (v: number) => Math.round(v * 10) / 10
export const pts = (...p: (readonly [number, number])[]) => p.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')

/** The one hatch, defined once per page. */
export const Defs = () => (
  <svg class="defs" width="0" height="0" aria-hidden="true">
    <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <path d="M0 0V5" class="hatch" />
    </pattern>
  </svg>
)

export function Plate({ w, h, label, children, cls = '' }: { w: number; h: number; label: string; cls?: string } & Kids) {
  return (
    <svg class={`plate ${cls}`} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label}>
      {children}
    </svg>
  )
}

/** How far one unit of depth moves right and up. */
export const DX = 0.42
export const DY = -0.42

type BlockProps = { x: number; y: number; w: number; h: number; d?: number; tone?: 0 | 1 | 2 | 3; hot?: boolean; ghost?: boolean }
/** A solid seen from the front, a little from above and the right. x and y are the top left of its front face. */
export function Block({ x, y, w, h, d = 14, tone = 0, hot = false, ghost = false }: BlockProps) {
  const [dx, dy] = [d * DX, d * DY]
  if (ghost) return <rect class="ghost" x={n(x)} y={n(y)} width={n(w)} height={n(h)} />
  return (
    <g class={hot ? 'solid hot' : 'solid'}>
      <polygon class="top" points={pts([x, y], [x + dx, y + dy], [x + w + dx, y + dy], [x + w, y])} />
      <polygon class="side" points={pts([x + w, y], [x + w + dx, y + dy], [x + w + dx, y + h + dy], [x + w, y + h])} />
      <polygon class="shade" points={pts([x + w, y], [x + w + dx, y + dy], [x + w + dx, y + h + dy], [x + w, y + h])} />
      <rect class={`t${tone}`} x={n(x)} y={n(y)} width={n(w)} height={n(h)} />
    </g>
  )
}

/** A drum lying on its side or standing up, by its round face. */
export function Drum({ cx, cy, r, d = 16, tone = 0 }: { cx: number; cy: number; r: number; d?: number; tone?: 0 | 1 | 2 | 3 }) {
  const [dx, dy] = [d * DX, d * DY]
  const q = r * Math.SQRT1_2
  const back = `M${n(cx - q)} ${n(cy - q)}L${n(cx - q + dx)} ${n(cy - q + dy)}A${r} ${r} 0 0 1 ${n(cx + q + dx)} ${n(cy + q + dy)}L${n(cx + q)} ${n(cy + q)}Z`
  return (
    <g class="solid">
      <path class="side" d={back} />
      <path class="shade" d={back} />
      <circle class={`t${tone}`} cx={n(cx)} cy={n(cy)} r={r} />
    </g>
  )
}

/** A line from a label to the thing it names, ending in a dot. */
export function Leader({ from, to }: { from: [number, number]; to: [number, number] }) {
  return (
    <g class="leader">
      <path d={`M${n(from[0])} ${n(from[1])}L${n(to[0])} ${n(to[1])}`} />
      <circle cx={n(to[0])} cy={n(to[1])} r="2.6" />
    </g>
  )
}

export function T({ x, y, at = 'start', cls = '', children }: { x: number; y: number; at?: 'start' | 'middle' | 'end'; cls?: string } & Kids) {
  return (
    <text x={n(x)} y={n(y)} text-anchor={at} class={cls}>
      {children}
    </text>
  )
}

/** Turns a pointer position into the units of the drawing it is over. */
export function locate(svg: SVGSVGElement, e: { clientX: number; clientY: number }): [number, number] {
  const box = svg.getBoundingClientRect()
  const view = svg.viewBox.baseVal
  return [((e.clientX - box.left) / box.width) * view.width, ((e.clientY - box.top) / box.height) * view.height]
}

/** Pointer handlers for anything that is dragged inside a plate. */
export function drag(move: (x: number, y: number, first: boolean) => void, done?: () => void) {
  const at = (e: PointerEvent, first: boolean) => {
    const el = e.currentTarget as SVGElement
    move(...locate(el.ownerSVGElement ?? (el as SVGSVGElement), e), first)
  }
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button) return
      ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
      at(e, true)
    },
    onPointerMove: (e: PointerEvent) => {
      if ((e.currentTarget as Element).hasPointerCapture(e.pointerId)) at(e, false)
    },
    onPointerUp: () => done?.(),
    onLostPointerCapture: () => done?.(),
  }
}

/** Arrow keys, Home and End for a parameter. */
export function keys(p: Param) {
  return (e: KeyboardEvent) => {
    const big = e.shiftKey ? 5 : 1
    const by = { ArrowRight: big, ArrowUp: big, ArrowLeft: -big, ArrowDown: -big, PageUp: 5, PageDown: -5 }[e.key]
    if (e.key === 'Home') p.at.value = p.min
    else if (e.key === 'End') p.at.value = p.max
    else if (by) p.at.value = settle(p, p.at.value + by * p.step)
    else return
    e.preventDefault()
  }
}

export const slider = (p: Param): Record<string, unknown> => ({
  role: 'slider',
  tabIndex: 0,
  'aria-label': p.name,
  'aria-valuemin': p.min,
  'aria-valuemax': p.max,
  'aria-valuenow': p.at.value,
  'aria-valuetext': p.show(p.at.value),
  onKeyDown: keys(p),
})

/** The one handle in the book. `to` maps a value to a place and `from` maps a place back to a value. */
export function Knob({ p, to, from, axis = 'x' }: { p: Param; to: (v: number) => [number, number]; from: (x: number, y: number) => number; axis?: 'x' | 'y' | 'xy' }) {
  const [x, y] = to(p.at.value)
  return (
    <g class={`knob ${axis}`} transform={`translate(${n(x)} ${n(y)})`} {...slider(p)} {...drag((px, py) => (p.at.value = settle(p, from(px, py))))}>
      <circle class="reach" r="24" />
      <circle class="grip" r="11" />
      <path class="notch" d={axis === 'y' ? 'M-4.5 -2.5H4.5M-4.5 2.5H4.5' : axis === 'x' ? 'M-2.5 -4.5V4.5M2.5 -4.5V4.5' : 'M-4 0H4M0 -4V4'} />
    </g>
  )
}

/** Buttons that pick one of a parameter's named options. */
export function Pick({ p, label }: { p: Param; label: string }) {
  return (
    <fieldset class="pick">
      <legend>{label}</legend>
      {p.options!.map((o, i) => (
        <button type="button" key={o} aria-pressed={p.at.value === i} onClick={() => (p.at.value = i)}>
          {o}
        </button>
      ))}
    </fieldset>
  )
}

export const still = () => typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches

/** Calls `frame` with the seconds since the last one, only while the element is on screen and motion is welcome. */
export function useFrames(frame: (dt: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(frame)
  latest.current = frame
  useEffect(() => {
    if (still() || !ref.current) return
    let id = 0
    let before = 0
    const tick = (now: number) => {
      if (before) latest.current(Math.min(0.05, (now - before) / 1000))
      before = now
      id = requestAnimationFrame(tick)
    }
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(id)
      before = 0
      if (entry!.isIntersecting) id = requestAnimationFrame(tick)
    })
    watch.observe(ref.current)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(id)
    }
  }, [])
  return ref
}

export const path = (p: readonly (readonly [number, number])[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('')
export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)

/** Click, Enter or Space, for drawings that act as buttons. */
export const press = (act: () => void) => ({
  tabIndex: 0,
  onClick: act,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    act()
  },
})
