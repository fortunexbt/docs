/** Puts the pages together. Everything here runs once, at build time. */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import type { FunctionComponent } from 'preact'
import { renderToString } from 'preact-render-to-string'
import { claims, sentence, starts } from '../claims/claim.ts'
import '../claims/book.ts'
import { values } from '../book/values.ts'
import lock from '../claims/claims.lock.json' with { type: 'json' }
import { all } from '../figures/all.ts'
import { Sentence } from '../figures/claim.tsx'
import { Defs, type Shape } from '../figures/kit.tsx'
import type { Facts } from '../scripts/facts.ts'
import { projects } from '../scripts/projects.ts'
import { front, type Heading, type Hooks, render } from './markdown.ts'

const root = new URL('../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
export const origin = 'https://fortunexbt-docs.vercel.app'

export const partNames = ['Control', 'Evidence', 'Flow', 'Time and shape'] as const
export type Chapter = { no: number; slug: string; part: number; title: string; lede: string; meta: Record<string, string>; body: string; feeds: string[] }
export const chapters: Chapter[] = readdirSync(new URL('book/chapters', root))
  .sort()
  .map((file, i) => {
    const { meta, body } = front(read(`book/chapters/${file}`))
    return {
      no: i + 1,
      slug: file.replace(/^\d+-|\.md$/g, ''),
      part: Number(meta.part),
      title: meta.title!,
      lede: meta.lede!,
      meta,
      body,
      feeds: meta.projects ? meta.projects.split(', ') : [],
    }
  })

const { read: factsRead, projects: facts } = JSON.parse(read('data/facts.json')) as { read: string; projects: Record<string, Facts> }

type Tally = { engine: string; made: number; words: number; claims: number; tests: number; neither: number }
const mutants = () => {
  const { engines, total } = JSON.parse(read('data/mutants.json')) as { engines: Tally[]; total: Tally }
  const row = (t: Tally, name: string) => `<tr><th scope="row">${name}</th><td>${t.made}</td><td>${t.words}</td><td>${t.claims}</td><td>${t.tests}</td><td>${t.neither}</td></tr>`
  const share = (n: number) => `${Math.round((100 * n) / total.made)}%`
  return `<p>Out of ${total.made} changes, the claims noticed ${total.claims}, which is ${share(total.claims)}. In ${total.words} of those a sentence became false, became impossible to break, or could no longer be worked out. In the rest the words survived and a printed number or a breaking point moved. The ordinary tests noticed ${total.tests}, or ${share(total.tests)}. The claims caught ${total.made - total.neither - total.tests} that the tests let through, and ${total.neither} got past both.</p><div class="scroll"><table><thead><tr><th scope="col">Engine</th><th scope="col">Changes</th><th scope="col">Words broke</th><th scope="col">Claims noticed</th><th scope="col">Tests noticed</th><th scope="col">Neither</th></tr></thead><tbody>${engines.map((t) => row(t, t.engine)).join('')}${row(total, 'All')}</tbody></table></div>`
}

export type Assets = { css: string; js: string }
export type Page = { path: string; title: string; html: string; search: { url: string; title: string; text: string }[] }

const strip = (html: string) =>
  html
    .replace(/<svg[\s\S]*?<\/svg>|<annotation[\s\S]*?<\/annotation>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const mark = (n: number) => `<span class="no">${n}</span>`

const claimHtml = (id: string, big = false) => {
  if (!claims.has(id)) throw new Error(`no claim ${id}`)
  return `<div class="island" id="${id}" data-claim="${id}"${big ? ' data-big' : ''}>${renderToString(<Sentence id={id} big={big} />)}</div>`
}
const figureHtml = (chapter: string, name: string, extra: Record<string, unknown> = {}) => {
  const F = all[chapter]?.[name] as FunctionComponent<Shape> | undefined
  if (!F) throw new Error(`no figure ${chapter}/${name}`)
  const props = Object.keys(extra).length ? ` data-props='${JSON.stringify(extra)}'` : ''
  // Both shapes are printed and the stylesheet shows one, so a phone without JavaScript gets the phone's drawing.
  return `<div class="island figure" data-figure="${chapter}/${name}"${props}><div class="w">${renderToString(<F narrow={false} {...extra} />)}</div><div class="n">${renderToString(<F narrow {...extra} />)}</div></div>`
}

const hooks = (chapter: string, no: number, names: string[]): Hooks => ({
  claim: (id) => claimHtml(id),
  figure: (name, caption) =>
    `<figure id="fig-${name.toLowerCase()}">${figureHtml(chapter, name)}<figcaption><a href="#fig-${name.toLowerCase()}">Figure ${no}.${names.indexOf(name) + 1}</a> ${caption.replace(/^<p>|<\/p>\s*$/g, '')}</figcaption></figure>`,
  cite: (name) => {
    if (!names.includes(name)) throw new Error(`${chapter} cites ${name}, which it does not have`)
    return `<a href="#fig-${name.toLowerCase()}">Figure ${no}.${names.indexOf(name) + 1}</a>`
  },
  mutants,
  value: (name) => {
    if (!(name in values)) throw new Error(`no value ${name}`)
    return `<span class="computed">${values[name]}</span>`
  },
})

function shell(o: { path: string; title: string; about: string; part: number; main: string; assets: Assets; at?: number; kind: string }): string {
  const tabs = chapters.map((c) => `<a href="/${c.slug}" class="p${c.part}"${c.no === o.at ? ' aria-current="page"' : ''}>${mark(c.no)}<span>${esc(c.title)}</span></a>`).join('')
  const url = origin + (o.path === '/' ? '' : o.path)
  const before = o.at && chapters[o.at - 2]
  const after = o.at ? chapters[o.at] : undefined
  const title = o.path === '/' ? 'Field Manual' : `${o.title} | Field Manual`
  return `<!doctype html>
<html lang="en" data-part="${o.part}" class="${o.kind}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(o.about)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.about)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/card.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>try{const t=localStorage.theme;if(t)document.documentElement.dataset.theme=t}catch{}</script>
<link rel="preload" href="/fonts/piazzolla.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/b612.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${o.assets.css}">
<script type="module" src="${o.assets.js}"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the text</a>
${renderToString(<Defs />)}
<header class="bar"><a class="home" href="/">Field Manual</a><a href="/#contents">Contents</a><a href="/projects">Projects</a><button type="button" data-do="search">Search</button><button type="button" data-do="theme">Dark</button></header>
<nav class="edge" aria-label="Chapters">${tabs}</nav>
<main id="main">
${o.main}
</main>
${o.at ? `<nav class="turn" aria-label="Previous and next chapter">${before ? `<a rel="prev" href="/${before.slug}">${mark(before.no)}${esc(before.title)}</a>` : '<span></span>'}${after ? `<a rel="next" href="/${after.slug}">${mark(after.no)}${esc(after.title)}</a>` : `<a rel="next" href="/checks">How this book checks itself</a>`}</nav>` : ''}
<footer><p>Written and drawn by <a href="https://fortunexbt.com">fortunexbt</a>. The <a href="https://github.com/fortunexbt/docs">text, engines and tests</a> are public under the MIT licence.</p><p><a href="/checks">How this book checks itself</a></p><p><a href="https://fortunexbt.com/support">Support this project</a></p></footer>
<dialog class="search" aria-label="Search"><form method="dialog"><input type="search" placeholder="Search the manual" aria-label="Search the manual" autocomplete="off" spellcheck="false"><button>Close</button></form><ol></ol></dialog>
</body>
</html>
`
}

function chapterPage(c: Chapter, assets: Assets): Page {
  const names = [c.meta.figure!, ...[...c.body.matchAll(/^::figure (\w+)$/gm)].map((m) => m[1]!)]
  const h = hooks(c.slug, c.no, names)
  const { html, headings } = render(c.body, h)
  const used = c.feeds.map((s) => projects().find((p) => p.slug === s)).filter((p) => p !== undefined)
  const lead = `<header class="open">
<div class="head"><p class="where">${mark(c.no)}<span>Part ${c.part}. ${partNames[c.part - 1]}</span></p><h1>${esc(c.title)}</h1><p class="lede">${esc(c.lede)}</p></div>
${h.figure(names[0]!, `<p>${esc(c.meta.caption!)}</p>`)}
${claimHtml(c.meta.claim!)}
</header>`
  const from = `<section class="from"><h2 id="where-this-comes-from"><a href="#where-this-comes-from">Where this comes from</a></h2><ul>${used.map((p) => `<li><a href="/projects/${p.slug}">${esc(p.name)}</a></li>`).join('')}</ul></section>`
  const sections = split(`${lead}${html}`, headings)
  return {
    path: `/${c.slug}`,
    title: c.title,
    html: shell({ path: `/${c.slug}`, title: c.title, about: c.lede, part: c.part, at: c.no, main: `${lead}<div class="text">${html}${from}</div>`, assets, kind: 'chapter' }),
    search: sections.map((s) => ({ url: `/${c.slug}${s.id ? `#${s.id}` : ''}`, title: s.title ? `${c.title}: ${s.title}` : c.title, text: s.text })),
  }
}
function split(html: string, headings: Heading[]) {
  const out: { id: string; title: string; text: string }[] = []
  let rest = html
  let now = { id: '', title: '' }
  for (const h of headings) {
    const at = rest.indexOf(`id="${h.id}"`)
    if (at < 0) continue
    out.push({ ...now, text: strip(rest.slice(0, rest.lastIndexOf('<', at))) })
    rest = rest.slice(rest.indexOf('</h', at) + 5)
    now = { id: h.id, title: h.text }
  }
  out.push({ ...now, text: strip(rest) })
  return out
}

function cover(assets: Assets): Page {
  const contents = partNames
    .map((name, i) => {
      const mine = chapters.filter((c) => c.part === i + 1)
      return `<section class="band p${i + 1}" aria-labelledby="part-${i + 1}"><h2 id="part-${i + 1}">${name}</h2><ol class="of${mine.length}">${mine
        .map((c) => `<li><h3><a href="/${c.slug}">${mark(c.no)}${esc(c.title)}</a></h3>${c.slug === 'queue' ? claimHtml('queue.uneven') : claimHtml(c.meta.claim!)}</li>`)
        .join('')}</ol></section>`
    })
    .join('')
  const main = `<section class="cover"><h1 class="sr">Field Manual</h1>${claimHtml('queue.busy', true)}${figureHtml('queue', 'Queue', { cover: true })}
<div class="intro"><p>Drag the red number until the sentence stops being true. This manual teaches the hard idea inside each thing I have built, and every claim in it works like that one: the page computes it, you can move what it rests on, and it tells you how far you can go before it breaks.</p><p>There are ${claims.size} of them, and they are all checked before a page is published. If one has stopped being true, or if nothing could make it false, nothing is published. <a href="/checks">How that works</a>, and how often it catches a mistake.</p></div></section>
<div id="contents">${contents}</div>`
  const about = 'Twelve chapters on the hard ideas inside my projects. Every claim is computed on the page, and shows how far its assumptions can move before it is false.'
  return { path: '/', title: 'Field Manual', html: shell({ path: '/', title: 'Field Manual', about, part: 2, main, assets, kind: 'front' }), search: [] }
}

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function projectPages(assets: Assets): Page[] {
  const recheck = JSON.parse(read('book/recheck.json')) as { waiting: string[] }
  const list = projects()
  const pages = list.map((p): Page => {
    const file = `book/projects/${p.slug}.md`
    if (!existsSync(new URL(file, root))) throw new Error(`${p.name} is on fortunexbt.com and has no page: write ${file}`)
    const f = facts[p.slug]
    if (!f) throw new Error(`no facts for ${p.slug}: run npm run facts`)
    const { meta, body } = front(read(file))
    const { html, headings } = render(body, hooks(p.slug, 0, []))
    const taught = chapters.filter((c) => c.feeds.includes(p.slug))
    const rows: [string, string][] = []
    if (p.links.length)
      rows.push(['Open', p.links.map((l) => `<a href="${l.url}">${esc(l.label)}</a>${f.live.some((v) => v.url === l.url && !v.ok) ? ' (not answering)' : ''}`).join(', ')])
    if (f.repo && f.commit) rows.push(['Last commit', `<a href="https://github.com/${f.repo}/commit/${f.commit.sha}">${f.commit.sha.slice(0, 7)}</a>, ${day(f.commit.date)}`])
    if (f.repo)
      rows.push(['Last release', f.release ? `<a href="https://github.com/${f.repo}/releases/tag/${f.release.tag}">${esc(f.release.tag)}</a>, ${day(f.release.date)}` : 'none'])
    if (f.repo) rows.push(['Licence', f.licence ? esc(f.licence) : 'no licence file, so all rights reserved'])
    if (!f.repo) rows.push(['Source', p.links.length ? 'not public' : 'not public, and there is nothing to open yet'])
    rows.push(['Read', day(factsRead)])
    const measured = f.results.map((r) => `<p>${esc(r.text)} <a href="${r.url}">Results file</a></p>`).join('')
    const main = `<header class="plain"><p class="where"><a href="/projects">Projects</a></p><h1>${esc(p.name)}</h1><p class="lede">${esc(meta.what!)}</p></header>
<div class="ref"><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
<div class="text">${html}${measured ? `<h2 id="measured"><a href="#measured">Measured</a></h2>${measured}` : ''}
<h2 id="chapters"><a href="#chapters">Chapters</a></h2>${taught.length ? `<ul>${taught.map((c) => `<li><a href="/${c.slug}">${c.no}. ${esc(c.title)}</a></li>`).join('')}</ul>` : `<p>${esc(meta.untaught ?? 'No chapter draws on this one yet.')}</p>`}</div></div>`
    return {
      path: `/projects/${p.slug}`,
      title: p.name,
      html: shell({ path: `/projects/${p.slug}`, title: p.name, about: meta.what!, part: 0, main, assets, kind: 'reference' }),
      search: split(main, [...headings, { id: 'chapters', text: 'Chapters' }]).map((s) => ({
        url: `/projects/${p.slug}${s.id ? `#${s.id}` : ''}`,
        title: s.title ? `${p.name}: ${s.title}` : p.name,
        text: s.text,
      })),
    }
  })
  for (const s of recheck.waiting) if (!list.some((p) => p.slug === s)) throw new Error(`book/recheck.json names ${s}, which is not a project`)
  const groups = [...new Set(list.map((p) => p.group))]
  const main = `<header class="plain"><h1>Projects</h1><p class="lede">What each one is, how to check its main claim, and what it does not do. The list and the dates come from fortunexbt.com and GitHub.</p></header>
<div class="index">${groups
    .map(
      (g) =>
        `<section><h2 id="${g.toLowerCase()}">${g}</h2><ul>${list
          .filter((p) => p.group === g)
          .map((p) => {
            const { meta } = front(read(`book/projects/${p.slug}.md`))
            const taught = chapters.filter((c) => c.feeds.includes(p.slug))
            return `<li><h3><a href="/projects/${p.slug}">${esc(p.name)}</a></h3><p>${esc(meta.what!)}</p>${taught.length ? `<p class="tabs">${taught.map((c) => `<a class="p${c.part}" href="/${c.slug}" title="${esc(c.title)}">${mark(c.no)}<span class="sr">${esc(c.title)}</span></a>`).join('')}</p>` : ''}</li>`
          })
          .join('')}</ul></section>`,
    )
    .join('')}</div>`
  return [
    {
      path: '/projects',
      title: 'Projects',
      html: shell({
        path: '/projects',
        title: 'Projects',
        about: 'What each project is, how to check its main claim and what it does not do.',
        part: 0,
        main,
        assets,
        kind: 'reference',
      }),
      search: [],
    },
    ...pages,
  ]
}

function checksPage(assets: Assets): Page {
  const { meta, body } = front(read('book/checks.md'))
  const list = [...claims.values()]
    .map((c) => {
      const l = (lock as Record<string, { tolerance: Record<string, string> }>)[c.id]!
      const ch = chapters[c.chapter - 1]!
      return `<li><a href="/${ch.slug}#${c.id}">${esc(sentence(c, starts(c)))}</a> <span>${Object.entries(l.tolerance)
        .map(([slot, t]) => `${c.assume[slot].name}: ${t.charAt(0).toLowerCase()}${t.slice(1)}`)
        .join(' ')}</span></li>`
    })
    .join('')
  const { html, headings } = render(body, hooks('checks', 0, []))
  const main = `<header class="plain"><h1>${esc(meta.title!)}</h1><p class="lede">${esc(meta.lede!)}</p></header><div class="text">${html}<h2 id="every-claim"><a href="#every-claim">Every claim</a></h2><ol class="every">${list}</ol></div>`
  return {
    path: '/checks',
    title: meta.title!,
    html: shell({ path: '/checks', title: meta.title!, about: meta.lede!, part: 0, main, assets, kind: 'reference' }),
    search: split(main, headings).map((s) => ({ url: `/checks${s.id ? `#${s.id}` : ''}`, title: s.title || meta.title!, text: s.text })),
  }
}

const lost = (assets: Assets): Page => ({
  path: '/404',
  title: 'No such page',
  html: shell({
    path: '/404',
    title: 'No such page',
    about: 'That page is not in the manual.',
    part: 0,
    assets,
    kind: 'reference',
    main: '<header class="plain"><h1>No such page</h1><p class="lede">That address is not in the manual. The <a href="/#contents">contents</a> list every chapter, and <a href="/projects">projects</a> has a page for each thing I have built.</p></header>',
  }),
  search: [],
})

export const build = (assets: Assets): Page[] => [cover(assets), ...chapters.map((c) => chapterPage(c, assets)), ...projectPages(assets), checksPage(assets), lost(assets)]
