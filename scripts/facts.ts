/**
 * Everything on the reference pages that changes without anyone editing the manual: licence, last commit,
 * last release, whether the live page answers, and results read out of each project's own files.
 * Needs no secret. GITHUB_TOKEN only raises the rate limit.
 */
import { writeFileSync } from 'node:fs'
import { projects } from './projects.ts'

export type Facts = {
  repo: string | null
  licence: string | null
  commit: { sha: string; date: string } | null
  release: { tag: string; date: string } | null
  live: { url: string; ok: boolean }[]
  results: { text: string; url: string }[]
}

type Rates = Record<string, { n: number; silent_wrong: { rate: number } }>
type Proposer = { proposer: string; ungated: { fp: number; tn: number }; gated: { fp: number; tn: number } }
const percent = (v: number) => `${(100 * v).toFixed(1)}%`

/** One result per project that keeps a results file. The wording is here and the numbers are in the file. */
// biome-ignore lint/suspicious/noExplicitAny: the shape is checked by reading it, and a change fails the run
const results: Record<string, { path: string; say: (d: any) => string }> = {
  tablebeam: {
    path: 'eval/results.json',
    say: ({ executors }: { executors: { wtq: Rates } }) => {
      const r = executors.wtq
      const share = (k: string) => percent(r[k]!.silent_wrong.rate)
      return `On ${r.pandas!.n} questions about real Wikipedia tables, wrong answers given without a warning were ${share('tablebeam')} for Tablebeam, ${share('pandas')} for pandas, ${share('sqlite')} for SQLite and ${share('duckdb')} for DuckDB, all with their default readers.`
    },
  },
  'world-watch': {
    path: 'eval/severity/results.json',
    say: ({ documents, proposers }: { documents: number; proposers: Proposer[] }) => {
      const p = proposers.find((x) => x.proposer === 'eager')!
      const rate = (g: { fp: number; tn: number }) => percent(g.fp / (g.fp + g.tn))
      return `Over ${documents.toLocaleString('en-GB')} news documents, a proposer that calls everything severe raised ${rate(p.ungated)} of the harmless ones without the evidence check and ${rate(p.gated)} with it.`
    },
  },
}

const token = process.env.GITHUB_TOKEN
async function github<T>(path: string): Promise<T | null> {
  const r = await fetch(`https://api.github.com/${path}`, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'field-manual', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${path}`)
  return (await r.json()) as T
}
const answers = async (url: string): Promise<boolean> => {
  for (let i = 0; i < 3; i++)
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(20000) })).ok) return true
    } catch {}
  return false
}

if (import.meta.main) {
  const out: Record<string, Facts> = {}
  for (const p of projects()) {
    const repo = p.links.map((l) => /^https:\/\/github\.com\/([^/]+\/[^/]+)$/.exec(l.url)?.[1]).find(Boolean) ?? null
    const live = await Promise.all(p.links.filter((l) => !l.url.startsWith('https://github.com')).map(async (l) => ({ url: l.url, ok: await answers(l.url) })))
    const facts: Facts = { repo, licence: null, commit: null, release: null, live, results: [] }
    if (repo) {
      const [info, commits, release] = await Promise.all([
        github<{ license: { spdx_id: string; name: string } | null }>(`repos/${repo}`),
        github<{ sha: string; commit: { committer: { date: string } } }[]>(`repos/${repo}/commits?per_page=1`),
        github<{ tag_name: string; published_at: string }>(`repos/${repo}/releases/latest`),
      ])
      if (!info || !commits?.[0]) throw new Error(`${repo} is not public any more`)
      facts.licence = info.license ? (info.license.spdx_id === 'NOASSERTION' ? info.license.name : info.license.spdx_id) : null
      facts.commit = { sha: commits[0].sha, date: commits[0].commit.committer.date.slice(0, 10) }
      facts.release = release && { tag: release.tag_name, date: release.published_at.slice(0, 10) }
      const r = results[p.slug]
      if (r) {
        const url = `https://raw.githubusercontent.com/${repo}/${facts.commit.sha}/${r.path}`
        const data = await fetch(url)
        if (!data.ok) throw new Error(`${p.slug} no longer has ${r.path}`)
        facts.results.push({ text: r.say(await data.json()), url: `https://github.com/${repo}/blob/${facts.commit.sha}/${r.path}` })
      }
    }
    out[p.slug] = facts
    console.log(p.slug, facts.commit?.date ?? 'no public repository', facts.release?.tag ?? '', live.map((l) => (l.ok ? 'up' : 'DOWN')).join(' '))
  }
  for (const p of Object.values(out)) for (const r of p.results) if (/NaN|undefined/.test(r.text)) throw new Error(`A result file changed shape: ${r.text}`)
  writeFileSync(new URL('../data/facts.json', import.meta.url), `${JSON.stringify({ read: new Date().toISOString().slice(0, 10), projects: out }, null, 2)}\n`)
}
