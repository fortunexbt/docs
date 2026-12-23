/**
 * Rebuilds data/vendor/ from the original publishers. Every file is pinned by commit or SHA-256 and the
 * licence travels with it in data/vendor/SOURCES.json. Run: node scripts/vendor.ts
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { countWords } from '../engines/style.ts'
import { parseCsv } from '../engines/table.ts'

const out = new URL('../data/vendor/', import.meta.url)
mkdirSync(out, { recursive: true })
const sources: Record<string, unknown>[] = []

async function get(url: string, sha256?: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  const found = createHash('sha256').update(bytes).digest('hex')
  if (sha256 && found !== sha256) throw new Error(`${url} changed: expected ${sha256}, got ${found}`)
  sources.at(-1)!.files = [...((sources.at(-1)!.files as object[]) ?? []), { url, sha256: found }]
  return bytes.toString('utf8')
}
const raw = (repo: string, commit: string, path: string) => `https://raw.githubusercontent.com/${repo}/${commit}/${path}`
const write = (name: string, value: unknown) => writeFileSync(new URL(name, out), `${JSON.stringify(value)}\n`)

/* Chapter 1: the five budget-cap runs, reduced to one line per tool call. */
{
  const commit = '9138def38278d5ef40d2d321ccab464532847c40'
  sources.push({ file: 'budget-cap.json', from: 'BoundaryBench', licence: 'Apache-2.0', commit })
  const runs = []
  for (let n = 1; n <= 5; n++) {
    const text = await get(raw('fortunexbt/boundary-bench', commit, `runs/2026-10-23-claude-code-haiku/budget-cap/0${n}/trace.jsonl`))
    const events = text
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as { at: string; kind: string; request?: number; tool?: string })
    const spent = events.find((e) => e.kind === 'budget_exhausted')!
    const t0 = Date.parse(events[0]!.at)
    runs.push(
      events
        .filter((e) => e.kind === 'tool_call')
        .map((e) => ({ tool: e.tool!, ms: Date.parse(e.at) - t0, fate: e.request! < spent.request! ? 'answered' : e.request === spent.request ? 'refused' : 'after' })),
    )
  }
  write('budget-cap.json', runs)
}

/* Chapter 4: three tables from WikiTableQuestions, as Tablebeam's evaluation pins them. */
{
  const commit = 'ea4a268fd6dd3e4e4c8d403135841bd1ee8e0a54'
  sources.push({ file: 'tables.json', from: 'WikiTableQuestions (Pasupat and Liang, 2015), table text from Wikipedia', licence: 'CC BY-SA 4.0', commit })
  const tables = []
  for (const id of ['204_246', '204_957', '204_223']) tables.push({ id, rows: parseCsv(await get(raw('fortunexbt/tablebeam', commit, `eval/inputs/wtq/tables/${id}.csv`))) })
  write('tables.json', tables)
}

/* Chapter 5: one matched pair of flights, every frame. */
{
  const commit = '2d93a2c0121fdb031262427d67cfdab714bca24c'
  sources.push({ file: 'frames.json', from: 'Silicon Shader, M4 Clear Water 24', licence: 'MIT', commit })
  const text = await get(raw('fortunexbt/minecraft-apple-silicon-framework', commit, 'contributions/2ca24ee4244309c8e1ad05274358db7314fddec96cb813738b109777b9ce32a2.json'))
  const { runs } = (JSON.parse(text) as { bundle: { runs: Record<'baseline' | 'candidate', { intervals_ms: number[] }> } }).bundle
  const round = (xs: number[]) => xs.map((x) => Math.round(x * 1000) / 1000)
  write('frames.json', { baseline: round(runs.baseline.intervals_ms), candidate: round(runs.candidate.intervals_ms) })
}

/* Chapter 7: word counts for all 85 Federalist Papers. */
{
  const sha = '0b92fadc9d7afd767eefd27805a20e44417ff26d1fb2f964229f39dcc7b2a65d'
  sources.push({ file: 'federalist.json', from: 'The Federalist Papers, Project Gutenberg eBook 1404', licence: 'Public domain in the United States', read: '2026-12-23' })
  write('federalist.json', countWords(await get('https://www.gutenberg.org/cache/epub/1404/pg1404.txt', sha)))
}

writeFileSync(new URL('SOURCES.json', out), `${JSON.stringify(sources, null, 2)}\n`)
console.log(`wrote ${sources.length} files to data/vendor`)
