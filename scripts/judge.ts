/** Checks every claim that has been loaded against the copy a person last read. */
import { claims, explain, sentence, starts, sweep } from '../claims/claim.ts'
import lock from '../claims/claims.lock.json' with { type: 'json' }

export type Reading = { says: string; tolerance: Record<string, string>; truth: Record<string, string> }
export const readings: Record<string, Reading> = {}
export const problems: string[] = []

/** 0 is fine, 1 means the words are wrong, 2 means only that a number or a breaking point has moved. */
export function judge(): 0 | 1 | 2 {
  const kept = lock as Record<string, Reading>
  let worst: 0 | 1 | 2 = 0
  for (const c of claims.values()) {
    const a = starts(c)
    const says = sentence(c, a)
    const swept = Object.keys(c.assume).map((slot) => [slot, sweep(c, slot, a)] as const)
    if (!c.holds(c.work(a), a)) {
      problems.push(`${c.id} is not true as printed: ${says}`)
      worst = 1
    }
    if (swept.every(([, truth]) => truth.every(Boolean))) {
      problems.push(`${c.id} cannot be made false by anything the reader can move`)
      worst = 1
    }
    const now: Reading = {
      says,
      tolerance: Object.fromEntries(swept.map(([slot, truth]) => [slot, explain(c.assume[slot]!, truth, a[slot]!)])),
      truth: Object.fromEntries(swept.map(([slot, truth]) => [slot, truth.map((t) => (t ? '1' : '0')).join('')])),
    }
    readings[c.id] = now
    const was = kept[c.id]
    if (JSON.stringify(was) !== JSON.stringify(now)) {
      problems.push(`${c.id} changed:\n    was  ${was?.says} ${Object.values(was?.tolerance ?? {}).join(' ')}\n    now  ${says} ${Object.values(now.tolerance).join(' ')}`)
      worst ||= 2
    }
  }
  return worst
}
