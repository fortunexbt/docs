/** Asks every outside address in the built site whether it still answers. Needs the network. */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const found = new Map<string, string>()
for (const f of readdirSync(dist, { recursive: true, encoding: 'utf8' }))
  if (f.endsWith('.html')) for (const [, url] of readFileSync(`${dist}/${f}`, 'utf8').matchAll(/<a[^>]* href="(https:[^"#]+)/g)) found.set(url!.replace(/&amp;/g, '&'), f)

/** Publishers that turn scripts away answer 401, 403 or 429, which still proves that the page exists. */
const alive = (status: number) => status < 400 || [401, 403, 429].includes(status)
const ask = async (url: string): Promise<string | null> => {
  let last = ''
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(25000) })
      if (alive(r.status)) return null
      last = String(r.status)
      if (r.status === 404 || r.status === 410) break
    } catch (e) {
      last = (e as Error).message
    }
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
  }
  return last
}
let dead = 0
/** Links to this repository name files on main, so a file added in the same change is looked for on disk. */
const own = 'https://github.com/fortunexbt/docs/blob/main/'
const urls = [...found.keys()].filter((url) => {
  if (!url.startsWith(own)) return true
  if (existsSync(new URL(`../${url.slice(own.length)}`, import.meta.url))) return false
  dead++
  console.error(`  ${url} on ${found.get(url)}: no such file here`)
  return false
})
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let url = urls.pop(); url; url = urls.pop()) {
      const why = await ask(url)
      if (why === null) continue
      dead++
      console.error(`  ${url} on ${found.get(url)}: ${why}`)
    }
  }),
)
console.log(`${found.size} outside links asked, ${dead} dead`)
process.exitCode = dead ? 1 : 0
