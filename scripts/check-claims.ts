/**
 * The manual's own test. Fails if a sentence is not true as printed, if nothing in its range could make it
 * false, or if its wording has moved without anyone agreeing to it. `--write` accepts the new wording.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { claims, explain, sentence, starts, sweep } from '../claims/claim.ts'
import '../claims/book.ts'

const file = new URL('../claims/claims.lock.json', import.meta.url)
const problems: string[] = []
const lock: Record<string, { says: string; tolerance: Record<string, string>; truth: Record<string, string> }> = {}
for (const c of claims.values()) {
  const a = starts(c)
  const says = sentence(c, a)
  if (!c.holds(c.work(a), a)) problems.push(`${c.id} is not true as printed: ${says}`)
  const swept = Object.keys(c.assume).map((slot) => [slot, sweep(c, slot, a)] as const)
  if (swept.every(([, truth]) => truth.every(Boolean))) problems.push(`${c.id} cannot be made false by anything the reader can move`)
  lock[c.id] = {
    says,
    tolerance: Object.fromEntries(swept.map(([slot, truth]) => [slot, explain(c.assume[slot]!, truth, a[slot]!)])),
    truth: Object.fromEntries(swept.map(([slot, truth]) => [slot, truth.map((t) => (t ? '1' : '0')).join('')])),
  }
}
if (process.argv.includes('--write')) writeFileSync(file, `${JSON.stringify(lock, null, 2)}\n`)
else {
  const kept = JSON.parse(readFileSync(file, 'utf8')) as typeof lock
  for (const id of new Set([...Object.keys(kept), ...Object.keys(lock)]))
    if (JSON.stringify(kept[id]) !== JSON.stringify(lock[id]))
      problems.push(
        `${id} changed:\n    was  ${kept[id]?.says} ${Object.values(kept[id]?.tolerance ?? {}).join(' ')}\n    now  ${lock[id]?.says} ${Object.values(lock[id]?.tolerance ?? {}).join(' ')}`,
      )
}
for (const p of problems) console.error(`  ${p}`)
console.log(`${claims.size} claims checked, ${problems.length} problems`)
process.exitCode = problems.length ? 1 : 0
