/** A sitting cat, drawn in the character cells of a terminal, and the bytes it takes to send her there. */

import { rng } from './rng.ts'

type V = [number, number, number]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a: V) => Math.sqrt(dot(a, a))
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
/** Smooth union, which is what turns a pile of balls into an animal. */
const blend = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - (h * h * k) / 4
}
const ball = (p: V, c: V, r: V) => {
  const q: V = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]]
  return (len(q) - 1) * Math.min(r[0], r[1], r[2])
}
const stick = (p: V, a: V, b: V, ra: number, rb: number) => {
  const [pa, ba] = [sub(p, a), sub(b, a)]
  const h = Math.max(0, Math.min(1, dot(pa, ba) / dot(ba, ba)))
  return len([pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h]) - (ra + (rb - ra) * h)
}

/** Distance from a point to the cat. She faces +z, y is up, and she is about two units tall. */
export function cat(p: V): number {
  const m: V = [Math.abs(p[0]), p[1], p[2]]
  let d = ball(p, [0, -0.52, -0.12], [0.44, 0.5, 0.5])
  d = blend(d, ball(p, [0, -0.08, 0.1], [0.3, 0.44, 0.3]), 0.22)
  d = blend(d, ball(m, [0.27, -0.72, 0.04], [0.19, 0.27, 0.36]), 0.08)
  d = blend(d, stick(m, [0.13, -0.3, 0.28], [0.14, -0.93, 0.36], 0.1, 0.075), 0.07)
  d = blend(d, ball(m, [0.14, -0.95, 0.45], [0.095, 0.065, 0.14]), 0.05)
  d = blend(d, ball(p, [0, 0.5, 0.2], [0.34, 0.29, 0.29]), 0.12)
  d = blend(d, ball(m, [0.085, 0.4, 0.45], [0.105, 0.08, 0.09]), 0.05)
  d = blend(d, stick(m, [0.19, 0.66, 0.17], [0.27, 0.97, 0.13], 0.15, 0.02), 0.04)
  // The tail curls round from behind to the front paws.
  const tail: V[] = [
    [0.12, -0.9, -0.55],
    [0.5, -0.93, -0.4],
    [0.62, -0.94, 0.02],
    [0.46, -0.94, 0.42],
    [0.2, -0.93, 0.62],
  ]
  for (let i = 0; i < 4; i++) d = blend(d, stick(p, tail[i]!, tail[i + 1]!, 0.085 - i * 0.008, 0.077 - i * 0.008), 0.04)
  return d
}

/** Her surface as points: x y z, normal x y z, and how dark the fur is there, seven numbers each. */
export function skin(count: number, seed = 3): Float32Array {
  const u = rng(seed)
  const out = new Float32Array(count * 7)
  const e = 0.004
  // Four samples at the corners of a tetrahedron give the slope for the price of four distances.
  const slope = ([x, y, z]: V): V => {
    const [a, b, c, d] = [cat([x + e, y - e, z - e]), cat([x - e, y - e, z + e]), cat([x - e, y + e, z - e]), cat([x + e, y + e, z + e])]
    const g: V = [a - b - c + d, -a - b + c + d, -a + b - c + d]
    const l = len(g) || 1
    return [g[0] / l, g[1] / l, g[2] / l]
  }
  for (let made = 0; made < count; ) {
    let p: V = [(u() - 0.5) * 1.6, u() * 2.2 - 1.1, (u() - 0.5) * 1.7]
    let d = cat(p)
    if (Math.abs(d) > 0.14) continue
    let n = slope(p)
    for (let i = 0; i < 6 && Math.abs(d) > 0.003; i++) {
      p = [p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d]
      d = cat(p)
      if (Math.abs(d) > 0.003 || i === 0) n = slope(p)
    }
    if (Math.abs(d) > 0.01) continue
    out.set([...p, ...n, coat(p)], made * 7)
    made++
  }
  return out
}

/** Mackerel tabby: stripes round the body, rings on the tail, an M on the forehead, a pale bib, dark eyes and nose. */
function coat(p: V): number {
  const x = Math.abs(p[0])
  const face = p[2] > 0.3 && p[1] > 0.2
  if (face && Math.hypot(x - 0.15, p[1] - 0.55) < 0.075) return 1
  if (face && Math.hypot(x, (p[1] - 0.45) * 1.3) < 0.045) return 1
  if (p[2] > 0.2 && p[1] < 0.46 && p[1] > -0.45 && x < 0.15) return 0
  if (p[1] < -0.86 && Math.hypot(x, p[2]) > 0.4) return Math.sin(Math.atan2(p[2], p[0]) * 13) > 0.1 ? 0.7 : 0.1
  if (p[1] > 0.64) return p[2] > 0 && p[1] < 0.8 && Math.sin(x * 30 + 1.6) > 0.3 ? 0.6 : 0.1
  if (p[1] > 0.22) return 0.1
  return Math.sin(p[1] * 17 + Math.cos(p[2] * 4) * 1.2) > 0.45 ? 0.7 : 0.1
}

/** Brightness from 0 to 1 for every dot, or -1 where there is no cat. */
export type Picture = { width: number; height: number; light: Float32Array }

/**
 * Turns the points, keeps the nearest one in each dot, and lights it. `squash` is how much wider than tall
 * a dot is drawn, so that a cat stays a cat on cells that are twice as tall as they are wide.
 */
export function draw(points: Float32Array, width: number, height: number, turn: number, squash: number, lamp: V = [-0.38, 0.5, 0.78]): Picture {
  const light = new Float32Array(width * height).fill(-1)
  const depth = new Float32Array(width * height).fill(-Infinity)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const tilt = 0.16
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)]
  const scale = height / 2.22
  /** The dot a point falls in and how near it is, or -1 for one that faces away or misses the picture. */
  let z = 0
  const place = (i: number): number => {
    const [px, py, pz] = [points[i]!, points[i + 1]!, points[i + 2]!]
    if ((points[i + 5]! * c - points[i + 3]! * s) * ct + points[i + 4]! * st < -0.05) return -1
    const z0 = pz * c - px * s
    z = z0 * ct + py * st
    const col = Math.floor(width / 2 + ((px * c + pz * s) * scale) / squash)
    const row = Math.floor(height / 2 - (py * ct - z0 * st + 0.02) * scale)
    return col < 0 || row < 0 || col >= width || row >= height ? -1 : row * width + col
  }
  for (let i = 0; i < points.length; i += 7) {
    const at = place(i)
    if (at >= 0 && z > depth[at]!) depth[at] = z
  }
  // Each dot is the average of the points near its front, because one point alone makes the fur flicker.
  const sum = new Float32Array(width * height)
  const count = new Uint16Array(width * height)
  for (let i = 0; i < points.length; i += 7) {
    const at = place(i)
    if (at < 0 || z < depth[at]! - 0.06) continue
    const [nx, ny, nz] = [points[i + 3]!, points[i + 4]!, points[i + 5]!]
    const mz0 = nz * c - nx * s
    const lit = Math.max(0, (nx * c + nz * s) * lamp[0] + (ny * ct - mz0 * st) * lamp[1] + (mz0 * ct + ny * st) * lamp[2])
    sum[at]! += (0.08 + 0.98 * lit) * (1 - points[i + 6]!)
    count[at]!++
  }
  for (let at = 0; at < light.length; at++) if (count[at]) light[at] = Math.min(1, sum[at]! / count[at]!)
  // Close the holes left between points: a dot with cat on both sides of it is cat.
  const seen = light.slice()
  for (let r = 1; r < height - 1; r++)
    for (let q = 1; q < width - 1; q++) {
      const at = r * width + q
      if (seen[at]! >= 0) continue
      const near = [
        [at - 1, at + 1],
        [at - width, at + width],
        [at - width - 1, at + width + 1],
        [at - width + 1, at + width - 1],
      ].flatMap(([a, b]) => (seen[a!]! >= 0 && seen[b!]! >= 0 ? [seen[a!]!, seen[b!]!] : []))
      if (near.length) light[at] = near.reduce((a, b) => a + b) / near.length
    }
  return { width, height, light }
}

export type Mode = 'ascii' | 'blocks' | 'braille'
/** How many dots across and down one character cell holds. */
export const dots: Record<Mode, [number, number]> = { ascii: [1, 1], blocks: [1, 2], braille: [2, 4] }
/** Width over height of one dot, on a cell twice as tall as it is wide. */
export const dotShape = (mode: Mode): number => dots[mode][1] / dots[mode][0] / 2

export type Cell = { glyph: string; ink: number; paper: number }
export type Screen = { cols: number; rows: number; cells: Cell[] }
const blank: Cell = { glyph: ' ', ink: 0, paper: 0 }

const ramp = " .'-:~+=*o%#@"
/** Which bit of a Braille character each dot is. The first six came from Louis Braille, the last row from computing. */
const bit = [
  [0, 3],
  [1, 4],
  [2, 5],
  [6, 7],
] as const
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
/** 0 is no light. Inks 1 to 15 are shades, sent as 24-bit colour. */
const shade = (v: number) => (v < 0 ? 0 : 1 + Math.round(Math.sqrt(v) * 14))

export function encode(p: Picture, mode: Mode): Screen {
  const [dx, dy] = dots[mode]
  const cols = p.width / dx
  const rows = p.height / dy
  const cells: Cell[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (mode === 'ascii') {
        const v = p.light[r * p.width + c]!
        cells.push(v < 0 ? blank : { glyph: ramp[1 + Math.min(ramp.length - 2, Math.floor(v * (ramp.length - 1)))]!, ink: 0, paper: 0 })
      } else if (mode === 'blocks') {
        const top = shade(p.light[2 * r * p.width + c]!)
        const low = shade(p.light[(2 * r + 1) * p.width + c]!)
        cells.push(top || low ? { glyph: '▀', ink: top, paper: low } : blank)
      } else {
        let code = 0
        for (let y = 0; y < 4; y++)
          for (let x = 0; x < 2; x++) {
            const col = c * 2 + x
            const row = r * 4 + y
            const v = p.light[row * p.width + col]!
            if (v > 0 && Math.sqrt(v) > bayer[(row % 4) * 4 + (col % 4)]!) code |= 1 << bit[y]![x]!
          }
        cells.push(code ? { glyph: String.fromCharCode(0x2800 + code), ink: 0, paper: 0 } : blank)
      }
    }
  return { cols, rows, cells }
}

export const text = (s: Screen): string =>
  Array.from({ length: s.rows }, (_, r) =>
    s.cells
      .slice(r * s.cols, (r + 1) * s.cols)
      .map((c) => c.glyph)
      .join(''),
  ).join('\n')

const same = (a: Cell, b: Cell) => a.glyph === b.glyph && a.ink === b.ink && a.paper === b.paper
const colour = (ink: number, layer: 38 | 48) => (ink ? `${layer};2;${ink * 17};${ink * 17};${ink * 17}` : layer === 38 ? '39' : '49')

/**
 * The bytes that turn one screen into the next: a cursor jump to each run of changed cells, a colour change
 * only when the colour changes, and the new characters. With no `before`, every cell is sent.
 */
export function send(before: Screen | null, after: Screen): string {
  let out = ''
  let ink = 0
  let paper = 0
  for (let r = 0; r < after.rows; r++) {
    let cursor = -1
    for (let c = 0; c < after.cols; c++) {
      const i = r * after.cols + c
      const cell = after.cells[i]!
      if (before && same(before.cells[i]!, cell)) continue
      if (cursor !== c) out += `\x1b[${r + 1};${c + 1}H`
      const change: string[] = []
      if (cell.ink !== ink) change.push(colour(cell.ink, 38))
      if (cell.paper !== paper) change.push(colour(cell.paper, 48))
      if (change.length) out += `\x1b[${change.join(';')}m`
      ink = cell.ink
      paper = cell.paper
      out += cell.glyph
      cursor = c + 1
    }
  }
  return ink || paper ? `${out}\x1b[0m` : out
}

export const byteLength = (s: string): number => {
  let n = 0
  for (const ch of s) n += ch < '\u0080' ? 1 : ch < '\u0800' ? 2 : 3
  return n
}

/** A tiny terminal: applies what `send` wrote. It exists so the tests can check that nothing was left out. */
export function receive(screen: Screen, bytes: string): Screen {
  const cells = [...screen.cells]
  let at = 0
  let ink = 0
  let paper = 0
  for (const [token, body, kind] of bytes.matchAll(/\x1b\[([\d;]*)([Hm])|[\s\S]/g)) {
    if (kind === 'H') {
      const [r, c] = body!.split(';').map(Number)
      at = (r! - 1) * screen.cols + c! - 1
    } else if (kind === 'm') {
      const n = body!.split(';').map(Number)
      for (let i = 0; i < n.length; i++) {
        if (n[i] === 0) ink = paper = 0
        else if (n[i] === 39) ink = 0
        else if (n[i] === 49) paper = 0
        else if (n[i] === 38 || n[i] === 48) {
          if (n[i] === 38) ink = n[i + 2]! / 17
          else paper = n[i + 2]! / 17
          i += 4
        }
      }
    } else cells[at++] = { glyph: token, ink, paper }
  }
  return { ...screen, cells }
}
