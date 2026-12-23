/**
 * Chapters are Markdown plus five things of our own, each on a line that starts with two colons:
 *
 *   ::claim queue.busy          a claim, live
 *   ::figure Queue              a figure, live, captioned by the lines up to ::
 *   ::note                      a margin note, up to ::
 *   ::code engines/x.ts#name    one function, copied out of the source so it can never drift
 *   ::math                      a displayed equation, up to ::
 *
 * In running text, {{name}} prints a number the engines worked out and $x$ is an equation.
 */
import { readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import { createCssVariablesTheme, createHighlighter } from 'shiki'
import temml from 'temml'

const theme = createCssVariablesTheme({ name: 'ink', variablePrefix: '--c-', fontStyle: true })
const shiki = await createHighlighter({ themes: [theme], langs: ['ts', 'bash', 'python', 'json', 'text'] })
const highlight = (code: string, lang: string) => shiki.codeToHtml(code.trimEnd(), { lang: lang || 'text', theme: 'ink' }).replace(' tabindex="0"', '')
const md = new MarkdownIt({ html: false, typographer: true, quotes: '“”‘’' })

export const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const math = (tex: string, display = false): string => temml.renderToString(tex, { displayMode: display, throwOnError: true })

export type Hooks = {
  claim: (id: string) => string
  figure: (name: string, caption: string) => string
  /** Turns [[Name]] into a link to that figure. */
  cite: (name: string) => string
  value: (name: string) => string
  /** The table of deliberate mistakes and who noticed them. */
  mutants: () => string
}

/** Copies one exported declaration out of a source file, with the comment above it. */
export function excerpt(ref: string): { code: string; path: string; line: number } {
  const [path, name] = ref.split('#') as [string, string]
  const lines = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').split('\n')
  const at = lines.findIndex((l) => new RegExp(`^export (?:async )?(?:function|const|type) ${name}\\b`).test(l))
  if (at < 0) throw new Error(`${path} has no ${name}`)
  let end = at
  // A declaration ends at the first line that closes back to the margin.
  if (/[{([]$|=>$|=$/.test(lines[at]!))
    while (!/^[})\]]/.test(lines[++end]!) && !(lines[end]!.trim() && !/^\s/.test(lines[end + 1] ?? '') && !/^[})\]]/.test(lines[end + 1] ?? '')));
  return {
    code: lines
      .slice(at, end + 1)
      .join('\n')
      .replaceAll(/^export /gm, ''),
    path,
    line: at + 1,
  }
}

const inline = (text: string, h: Hooks): string => {
  const kept: string[] = []
  const keep = (html: string) => `\u0001${kept.push(html) - 1}\u0002`
  const marked = text
    .replace(/`[^`]+`/g, (code) => keep(md.renderInline(code)))
    .replace(/\{\{([\w.]+)\}\}/g, (_, name: string) => keep(h.value(name)))
    .replace(/\[\[(\w+)\]\]/g, (_, name: string) => keep(h.cite(name)))
    .replace(/\$([^$\n]+)\$/g, (_, tex: string) => keep(math(tex)))
  return md.render(marked).replace(/\u0001(\d+)\u0002/g, (_, i: string) => kept[Number(i)]!)
}

export type Heading = { id: string; text: string }

export function render(source: string, h: Hooks): { html: string; headings: Heading[] } {
  const headings: Heading[] = []
  const lines = source.split('\n')
  let out = ''
  let text: string[] = []
  const flush = () => {
    out += inline(text.join('\n'), h).replace(/<h([23])>(.*?)<\/h\1>/g, (_, level: string, inner: string) => {
      const plain = inner.replace(/<[^>]+>/g, '')
      const id = slug(plain)
      headings.push({ id, text: plain })
      return `<h${level} id="${id}"><a href="#${id}">${inner}</a></h${level}>`
    })
    text = []
  }
  for (let i = 0; i < lines.length; i++) {
    const m = /^::(\w+)\s*(\S*)$/.exec(lines[i]!)
    if (lines[i]!.startsWith('```')) {
      flush()
      const lang = lines[i]!.slice(3)
      const from = i + 1
      while (lines[++i] !== '```') if (i >= lines.length) throw new Error('a code block is never closed')
      out += highlight(lines.slice(from, i).join('\n'), lang)
      continue
    }
    if (!m) {
      text.push(lines[i]!)
      continue
    }
    flush()
    const [, kind, arg] = m as unknown as [string, string, string]
    const body = () => {
      const from = i + 1
      while (lines[++i] !== '::') if (i >= lines.length) throw new Error(`::${kind} ${arg} is never closed`)
      return lines.slice(from, i).join('\n')
    }
    if (kind === 'claim') out += h.claim(arg)
    else if (kind === 'figure') out += h.figure(arg, inline(body(), h))
    else if (kind === 'mutants') {
      body()
      out += h.mutants()
    } else if (kind === 'note') out += `<aside class="note">${inline(body(), h)}</aside>`
    else if (kind === 'math') out += `<div class="equation">${math(body(), true)}</div>`
    else if (kind === 'code') {
      const e = excerpt(arg)
      out += `<div class="source">${highlight(e.code, 'ts')}<p><a href="https://github.com/fortunexbt/docs/blob/main/${e.path}#L${e.line}">${e.path}</a></p></div>`
    } else throw new Error(`nothing handles ::${kind}`)
  }
  flush()
  return { html: out, headings }
}

/** A few `key: value` lines between two rules at the top of a file. */
export function front(source: string): { meta: Record<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(source)
  if (!m) throw new Error('no front matter')
  const meta = Object.fromEntries(m[1]!.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  return { meta, body: source.slice(m[0].length) }
}
