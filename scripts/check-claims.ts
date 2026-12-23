/** The manual's own test. `--write` accepts new wording and new breaking points, once you have read them. */
import { writeFileSync } from 'node:fs'
import '../claims/book.ts'
import { claims } from '../claims/claim.ts'
import lock from '../claims/claims.lock.json' with { type: 'json' }
import { judge, problems, readings } from './judge.ts'

judge()
for (const id of Object.keys(lock)) if (!claims.has(id)) problems.push(`${id} is in the lock file and no longer in the book`)
const write = process.argv.includes('--write')
if (write) writeFileSync(new URL('../claims/claims.lock.json', import.meta.url), `${JSON.stringify(readings, null, 2)}\n`)
const left = write ? problems.filter((p) => !p.includes('changed:') && !p.includes('lock file')) : problems
for (const p of left) console.error(`  ${p}`)
console.log(`${claims.size} claims checked, ${left.length} problems`)
process.exitCode = left.length ? 1 : 0
