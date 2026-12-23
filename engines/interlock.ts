/**
 * A small railway interlocking, and a search that proves it safe or finds the accident.
 *
 * Two tracks run west to east with one crossover between them. P and Q are the track sections that hold
 * the two ends of the crossover, and lever 1 moves both ends together.
 *
 *   W1 ----- P ----- E1
 *              \
 *   W2 ------- Q --- E2
 *
 * Six routes run through the junction. A route needs its points lying the right way and every section
 * ahead of the train free. The four rules below are what a lever frame enforces with metal bars.
 */

export type Section = 'W1' | 'W2' | 'P' | 'Q' | 'E1' | 'E2'
export type Points = 'normal' | 'reverse'
export type RouteId = 'a' | 'b' | 'c' | 'd' | 'e' | 'f'

export type Route = { id: RouteId; from: Section; path: Section[]; points: Points }

export const routes: readonly Route[] = [
  { id: 'a', from: 'W1', path: ['P', 'E1'], points: 'normal' },
  { id: 'b', from: 'W1', path: ['P', 'Q', 'E2'], points: 'reverse' },
  { id: 'c', from: 'W2', path: ['Q', 'E2'], points: 'normal' },
  { id: 'd', from: 'E1', path: ['P', 'W1'], points: 'normal' },
  { id: 'e', from: 'E2', path: ['Q', 'P', 'W1'], points: 'reverse' },
  { id: 'f', from: 'E2', path: ['Q', 'W2'], points: 'normal' },
]
export const route = (id: RouteId): Route => routes.find((r) => r.id === id)!

export type Rule = 'conflict' | 'occupied' | 'points' | 'approach'
export const rules: readonly Rule[] = ['conflict', 'occupied', 'points', 'approach']
export type Rules = Record<Rule, boolean>
export const allRules: Rules = { conflict: true, occupied: true, points: true, approach: true }

export type Train = {
  /** Where the train comes from. It leaves at the far end of whichever route it is given. */
  home: Section
  /** null before it arrives and after it leaves. */
  at: Section | null
  stage: 'due' | 'waiting' | 'passing' | 'moving' | 'arrived' | 'gone'
  route: RouteId | null
  /** How many sections of the path it has entered. */
  step: number
}

export type State = { points: Points; set: RouteId[]; trains: Train[] }

export const start = (homes: Section[] = ['W1', 'W2', 'E2']): State => ({
  points: 'normal',
  set: [],
  trains: homes.map((home) => ({ home, at: null, stage: 'due', route: null, step: 0 })),
})

export type Move =
  | { kind: 'points' }
  | { kind: 'clear'; route: RouteId }
  | { kind: 'restore'; route: RouteId }
  | { kind: 'arrive'; train: number }
  | { kind: 'pass'; train: number }
  | { kind: 'advance'; train: number }

export type Refusal = { rule: Rule | 'detection'; by: string }

const occupant = (s: State, section: Section) => s.trains.findIndex((t) => t.at === section)

/** Why a lever will not move, or null if it will. Detection (points must lie right) is never switched off. */
export function refuse(s: State, move: Move, on: Rules): Refusal | null {
  if (move.kind === 'points') {
    if (!on.points) return null
    const holder = s.set[0]
    if (holder) return { rule: 'points', by: `route ${holder} has the points locked` }
    const over = occupant(s, 'P') >= 0 ? 'P' : occupant(s, 'Q') >= 0 ? 'Q' : null
    return over ? { rule: 'points', by: `a train is standing on ${over}` } : null
  }
  if (move.kind === 'clear') {
    const r = route(move.route)
    if (s.set.includes(r.id)) return { rule: 'conflict', by: `route ${r.id} is already set` }
    if (r.points !== s.points) return { rule: 'detection', by: `the points are ${s.points}` }
    if (on.conflict) {
      const rival = s.set.find((id) => route(id).path.some((x) => r.path.includes(x)) || route(id).path.includes(r.from) || r.path.includes(route(id).from))
      if (rival) return { rule: 'conflict', by: `route ${rival} already holds part of the way` }
    }
    if (on.occupied) {
      const busy = r.path.find((x) => occupant(s, x) >= 0)
      if (busy) return { rule: 'occupied', by: `section ${busy} has a train in it` }
    }
    return null
  }
  if (move.kind === 'restore') {
    const user = s.trains.find((t) => t.route === move.route && t.stage !== 'arrived' && t.stage !== 'gone')
    if (on.approach && user) return { rule: 'approach', by: 'a train has already accepted the signal' }
    return null
  }
  return null
}

export type Hazard = { kind: 'collision' | 'derailed'; at: Section }

/** Applies a move that is physically possible. Returns the next state, or an accident. */
export function apply(s: State, move: Move): { state: State; hazard: Hazard | null } {
  const next: State = { points: s.points, set: [...s.set], trains: s.trains.map((t) => ({ ...t })) }
  let hazard: Hazard | null = null
  if (move.kind === 'points') {
    next.points = s.points === 'normal' ? 'reverse' : 'normal'
    const over = occupant(s, 'P') >= 0 ? 'P' : occupant(s, 'Q') >= 0 ? 'Q' : null
    if (over) hazard = { kind: 'derailed', at: over }
  } else if (move.kind === 'clear') next.set.push(move.route)
  else if (move.kind === 'restore') next.set = next.set.filter((id) => id !== move.route)
  else {
    const t = next.trains[move.train]!
    if (move.kind === 'arrive') {
      t.at = t.home
      t.stage = 'waiting'
    } else if (move.kind === 'pass') {
      // The driver has seen a clear signal and can no longer stop short of it.
      t.route = s.set.find((id) => route(id).from === t.at)!
      t.stage = 'passing'
    } else if (t.stage === 'arrived') {
      t.at = null
      t.stage = 'gone'
    } else {
      const r = route(t.route!)
      const into = r.path[t.step]!
      if (occupant(s, into) >= 0) hazard = { kind: 'collision', at: into }
      else if ((into === 'P' || into === 'Q') && s.points !== r.points) hazard = { kind: 'derailed', at: into }
      t.at = into
      t.step++
      t.stage = t.step === r.path.length ? 'arrived' : 'moving'
      // The route lets go once the train is clear of the junction.
      if (t.stage === 'arrived') next.set = next.set.filter((id) => id !== t.route)
    }
  }
  return { state: next, hazard }
}

/**
 * Every move the trains could make next. A train offered by the next signal box is a route into our
 * territory, so the conflict rule decides whether it may be accepted while one of ours leads the same way.
 */
export function trainMoves(s: State, on: Rules): Move[] {
  const out: Move[] = []
  const promised = (section: Section) =>
    s.set.some((id) => route(id).path.includes(section)) || s.trains.some((o) => o.route && o.stage !== 'arrived' && o.stage !== 'gone' && route(o.route).path.includes(section))
  for (const [i, t] of s.trains.entries()) {
    if (t.stage === 'due' && occupant(s, t.home) < 0 && !(on.conflict && promised(t.home))) out.push({ kind: 'arrive', train: i })
    if (t.stage === 'waiting' && s.set.some((id) => route(id).from === t.at)) out.push({ kind: 'pass', train: i })
    if (t.stage === 'passing' || t.stage === 'moving' || t.stage === 'arrived') out.push({ kind: 'advance', train: i })
  }
  return out
}

export function leverMoves(s: State, on: Rules): Move[] {
  const all: Move[] = [{ kind: 'points' }, ...routes.map((r): Move => (s.set.includes(r.id) ? { kind: 'restore', route: r.id } : { kind: 'clear', route: r.id }))]
  return all.filter((m) => !refuse(s, m, on))
}

const key = (s: State) => `${s.points[0]}${[...s.set].sort().join('')}|${s.trains.map((t) => `${t.at ?? '-'}${t.stage[0]}${t.stage[1]}${t.route ?? '-'}${t.step}`).join(',')}`

export type Proof = { states: number; accident: { moves: Move[]; hazard: Hazard } | null }

/** Breadth-first over every order of lever pulls and train movements. The first accident found is a shortest one. */
export function search(on: Rules, from: State = start()): Proof {
  const seen = new Map<string, { parent: string | null; move: Move | null }>([[key(from), { parent: null, move: null }]])
  let frontier: [string, State][] = [[key(from), from]]
  const path = (k: string | null): Move[] => {
    const out: Move[] = []
    for (let node = k ? seen.get(k) : undefined; node?.move; node = node.parent ? seen.get(node.parent) : undefined) out.unshift(node.move)
    return out
  }
  while (frontier.length) {
    const ahead: [string, State][] = []
    for (const [k, s] of frontier)
      for (const move of [...leverMoves(s, on), ...trainMoves(s, on)]) {
        const { state, hazard } = apply(s, move)
        if (hazard) return { states: seen.size, accident: { moves: [...path(k), move], hazard } }
        const nk = key(state)
        if (!seen.has(nk)) {
          seen.set(nk, { parent: k, move })
          ahead.push([nk, state])
        }
      }
    frontier = ahead
  }
  return { states: seen.size, accident: null }
}
