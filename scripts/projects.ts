/**
 * Which projects exist. fortunexbt.com publishes its own list at /llms.txt, so that file decides, and this
 * writes the part the manual needs to data/projects.json. `--check` compares without writing. A project without
 * public code gets no page here, because the manual only claims what a reader can run.
 */
import { readFileSync, writeFileSync } from 'node:fs'

export type Project = { slug: string; name: string; group: string; line: string; links: { label: string; url: string }[] }

export const slugOf = (name: string): string =>
  name
    .replace(/\(.*\)/, '')
    .replace(/[’']/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')

export function parse(text: string): Project[] {
  const out: Project[] = []
  let group = ''
  for (const row of text.split('\n')) {
    const heading = /^## (.+)$/.exec(row)
    if (heading) group = heading[1]!
    const item = /^- ([^:]+): (.+)$/.exec(row)
    if (!item || !['Work', 'Games', 'Lab'].includes(group)) continue
    const links = [...item[2]!.matchAll(/([^.<>,]+?) <(https:[^>]+)>/g)].map((m) => ({ label: m[1]!.trim(), url: m[2]! }))
    const first = links[0] ? item[2]!.indexOf(`${links[0].label} <`) : item[2]!.length
    out.push({ slug: slugOf(item[1]!), name: item[1]!, group, line: item[2]!.slice(0, first).trim(), links })
  }
  return out
}

const file = new URL('../data/projects.json', import.meta.url)
export const projects = (): Project[] => JSON.parse(readFileSync(file, 'utf8')) as Project[]

if (import.meta.main) {
  const found = parse(await (await fetch('https://fortunexbt.com/llms.txt')).text())
  if (found.length < 5) throw new Error('fortunexbt.com/llms.txt no longer lists projects the way this expects')
  if (process.argv.includes('--check')) {
    const [here, there] = [projects().map((p) => p.slug), found.map((p) => p.slug)]
    const missing = found.filter((p) => !here.includes(p.slug) && p.links.some((l) => l.url.startsWith('https://github.com/'))).map((p) => p.slug)
    const gone = here.filter((s) => !there.includes(s))
    for (const s of missing) console.error(`  ${s} is on fortunexbt.com and not in the manual`)
    for (const s of gone) console.error(`  ${s} is in the manual and no longer on fortunexbt.com`)
    process.exitCode = missing.length + gone.length ? 1 : 0
    console.log(`${there.length} projects on fortunexbt.com, ${missing.length} missing, ${gone.length} gone`)
  } else {
    writeFileSync(file, `${JSON.stringify(found, null, 2)}\n`)
    console.log(`${found.length} projects`)
  }
}
