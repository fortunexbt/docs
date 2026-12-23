/** Reads the built site and the text it came from. Works offline; scripts/check-links.ts covers other people's pages. */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { front } from '../build/markdown.ts'
import { projects } from './projects.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (p: string) => readFileSync(root + p, 'utf8')
const problems: string[] = []

/* Numbers. A figure in running text has to come from an engine or be on the chapter's list of fixed facts. */
const files = ['chapters', 'projects'].flatMap((d) => readdirSync(`${root}book/${d}`).map((f) => `book/${d}/${f}`)).concat('book/checks.md')
for (const file of files) {
  const { meta, body } = front(read(file))
  const allowed = new Set((meta.literals ?? '').split(' '))
  const text = [body, meta.lede, meta.what, meta.caption, meta.title]
    .join('\n')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^::math\n[\s\S]*?\n::$/gm, '')
    .replace(/^::(claim|figure|code).*$/gm, '')
    .replace(/<https:[^>]*>|`[^`]*`|\$[^$\n]*\$|\{\{[^}]*\}\}|\[\[\w+\]\]|\]\((?:<[^>]*>|[^)]*)\)+/g, '')
  for (const [token] of text.matchAll(/[\w@.,+-]*\d[\w.,%+-]*/g)) {
    const t = token.replace(/[.,]+$/, '')
    if (!allowed.has(t)) problems.push(`${file} types ${t} by hand. Work it out in book/values.ts, or add it to the page's literals if it can never change.`)
  }
}

/* Projects. Every one has a page and every page has a project. */
const slugs = projects().map((p) => p.slug)
for (const f of readdirSync(`${root}book/projects`))
  if (!slugs.includes(f.replace('.md', ''))) problems.push(`book/projects/${f} describes a project that is not on fortunexbt.com`)
for (const f of readdirSync(`${root}book/chapters`))
  for (const s of front(read(`book/chapters/${f}`)).meta.projects?.split(', ') ?? []) if (!slugs.includes(s)) problems.push(`book/chapters/${f} names ${s}, which is not a project`)

/* Links inside the site, anchors included. */
const pages = new Map<string, string>()
const walk = (dir: string) => {
  for (const f of readdirSync(`${root}dist${dir}`, { withFileTypes: true }))
    if (f.isDirectory()) walk(`${dir}${f.name}/`)
    else if (f.name.endsWith('.html')) pages.set((dir + f.name).replace(/\.html$/, '').replace(/\/index$/, '/'), readFileSync(`${root}dist${dir}${f.name}`, 'utf8'))
}
walk('/')
const ids = new Map([...pages].map(([p, html]) => [p, new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!))]))
const arrives = (from: string, link: string) => {
  const [path, anchor] = link.split('#') as [string, string | undefined]
  const page = path || from
  if (!pages.has(page)) return existsSync(`${root}dist${page}`) && page !== '/'
  return !anchor || ids.get(page)!.has(anchor)
}
let links = 0
for (const [page, html] of pages) {
  const seen = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!)
  for (const id of new Set(seen.filter((s, i) => seen.indexOf(s) !== i))) problems.push(`${page} has two elements called ${id}`)
  for (const [, link] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
    links++
    if (!arrives(page, link!)) problems.push(`${page} links to ${link}, which is not there`)
  }
}

for (const f of ['card.png', 'favicon.svg', 'search.json', 'sitemap.xml']) if (!existsSync(`${root}dist/${f}`)) problems.push(`${f} is missing from the site`)

/* Every address the manual has ever had still leads somewhere. */
const { redirects } = JSON.parse(read('vercel.json')) as { redirects: { source: string; destination: string }[] }
const follow = (url: string) => {
  for (const r of redirects) {
    const m = new RegExp(`^${r.source.replace(/\/:\w+\*/g, '(?:/.*)?').replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`).exec(url)
    if (m) return r.destination.replace(/:(\w+)/g, (_, k: string) => m.groups![k]!)
  }
  return url
}
const old = read('book/old-urls.txt').trim().split('\n')
for (const url of old) if (!arrives('/', follow(url))) problems.push(`the old address ${url} leads to ${follow(url)}, which is not there`)

for (const p of problems) console.error(`  ${p}`)
console.log(`${pages.size} pages, ${links} links inside the site and ${old.length} old addresses checked, ${problems.length} problems`)
process.exitCode = problems.length ? 1 : 0
