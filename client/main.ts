import '@preact/signals'
import { type ComponentType, h, hydrate, render } from 'preact'
import { params, settle } from '../claims/claim.ts'

type Module = Record<string, ComponentType<Record<string, unknown>>>
const figures: Record<string, () => Promise<Module>> = {
  stop: () => import('../figures/stop.tsx') as never,
  interlock: () => import('../figures/interlock.tsx') as never,
  chain: () => import('../figures/chain.tsx') as never,
  total: () => import('../figures/total.tsx') as never,
  pairs: () => import('../figures/pairs.tsx') as never,
  attempts: () => import('../figures/attempts.tsx') as never,
  authorship: () => import('../figures/authorship.tsx') as never,
  queue: () => import('../figures/queue.tsx') as never,
  rings: () => import('../figures/rings.tsx') as never,
  beat: () => import('../figures/beat.tsx') as never,
  replay: () => import('../figures/replay.tsx') as never,
  cells: () => import('../figures/cells.tsx') as never,
}
const claims: Record<string, () => Promise<unknown>> = {
  stop: () => import('../claims/stop.ts'),
  interlock: () => import('../claims/interlock.ts'),
  chain: () => import('../claims/chain.ts'),
  total: () => import('../claims/total.ts'),
  pairs: () => import('../claims/pairs.ts'),
  trials: () => import('../claims/attempts.ts'),
  style: () => import('../claims/authorship.ts'),
  queue: () => import('../claims/queue.ts'),
  rings: () => import('../claims/rings.ts'),
  beat: () => import('../claims/beat.ts'),
  replay: () => import('../claims/replay.ts'),
  cells: () => import('../claims/cells.ts'),
}

/* A link can carry changed assumptions: #queue.busy?queue.load=0.7 */
const wanted = new Map(new URLSearchParams(location.hash.split('?')[1] ?? ''))
const target = decodeURIComponent(location.hash.slice(1).split('?')[0]!)
if (wanted.size) document.getElementById(target)?.scrollIntoView({ block: 'center' })
function applyLink() {
  for (const [id, value] of wanted) {
    const p = params.get(id)
    if (!p) continue
    if (Number.isFinite(Number(value))) p.at.value = settle(p, Number(value))
    wanted.delete(id)
  }
}

const narrow = matchMedia('(max-width: 779px)')
const untouched = () => [...params.values()].every((p) => p.at.value === p.start)
/** Takes over the printed state, or draws afresh if something on the page has already been moved. */
function start(el: Element, C: ComponentType<never>, props: Record<string, unknown>) {
  const node = h(C as ComponentType<Record<string, unknown>>, props)
  if (untouched()) hydrate(node, el)
  else {
    el.textContent = ''
    render(node, el)
  }
}

async function wake(el: HTMLElement) {
  const { claim, figure, big, props } = el.dataset
  if (claim) {
    const [{ Sentence }] = await Promise.all([import('../figures/claim.tsx'), claims[claim.split('.')[0]!]!()])
    start(el, Sentence as ComponentType<never>, { id: claim, big: big !== undefined })
  } else if (figure) {
    const [chapter, name] = figure.split('/') as [string, string]
    const C = (await figures[chapter]!())[name]!
    const given = props ? JSON.parse(props) : {}
    const [wide, thin] = [el.querySelector(':scope > .w')!, el.querySelector(':scope > .n')!]
    // One drawing stays live. The other is emptied and only drawn if the window crosses the line.
    const show = (first: boolean) => {
      const [live, idle] = narrow.matches ? [thin, wide] : [wide, thin]
      if (first) idle.textContent = ''
      else render(null, idle)
      if (first) start(live, C as ComponentType<never>, { ...given, narrow: narrow.matches })
      else render(h(C, { ...given, narrow: narrow.matches }), live)
    }
    show(true)
    narrow.addEventListener('change', () => show(false))
  }
  applyLink()
  el.dataset.live = ''
}
const near = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        near.unobserve(e.target)
        void wake(e.target as HTMLElement)
      }
  },
  { rootMargin: '500px 0px' },
)
for (const el of document.querySelectorAll('.island')) near.observe(el)

/* Theme. */
const html = document.documentElement
const themeButton = document.querySelector<HTMLButtonElement>('[data-do=theme]')!
const dark = () => (html.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark'
const label = () => (themeButton.textContent = dark() ? 'Light' : 'Dark')
const flip = () => {
  html.dataset.theme = dark() ? 'light' : 'dark'
  try {
    localStorage.theme = html.dataset.theme
  } catch {}
  label()
}
themeButton.onclick = flip
label()

/* Search. The index is one file, fetched the first time you look. */
type Entry = { url: string; title: string; text: string }
const box = document.querySelector<HTMLDialogElement>('dialog.search')!
const input = box.querySelector('input')!
const list = box.querySelector('ol')!
let index: Promise<Entry[]> | undefined
const open = () => {
  index ??= fetch('/search.json').then((r) => r.json() as Promise<Entry[]>)
  box.showModal()
  input.select()
}
document.querySelector<HTMLButtonElement>('[data-do=search]')!.onclick = open
box.onclick = (e) => e.target === box && box.close()
input.oninput = async () => {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
  const entries = await index!
  const found = entries
    .map((e) => {
      const [title, body] = [e.title.toLowerCase(), e.text.toLowerCase()]
      let score = 0
      for (const w of words) {
        const inBody = body.split(w).length - 1
        if (!title.includes(w) && !inBody) return { e, score: 0 }
        score += (title.includes(w) ? 20 : 0) + Math.min(8, inBody)
      }
      return { e, score }
    })
    .filter((r) => r.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 9)
  list.replaceChildren(
    ...found.map(({ e }) => {
      const at = Math.max(0, e.text.toLowerCase().indexOf(words[0]!) - 40)
      const li = document.createElement('li')
      const a = document.createElement('a')
      const b = document.createElement('b')
      a.href = e.url
      b.textContent = e.title
      a.append(b, `${at ? '… ' : ''}${e.text.slice(at ? e.text.indexOf(' ', at) + 1 : 0, at + 150)} …`)
      li.append(a)
      return li
    }),
  )
  if (!found.length && words.length) list.textContent = 'Nothing in the manual matches that.'
}
input.onkeydown = (e) => {
  if (e.key !== 'Enter') return
  e.preventDefault()
  const first = list.querySelector('a')
  if (!first) return
  box.close()
  location.assign(first.href)
}
list.onclick = () => box.close()

/* Keys: / searches, arrows turn the page, t changes the light. */
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || box.open || document.activeElement !== document.body) return
  if (e.key === '/') {
    e.preventDefault()
    open()
  } else if (e.key === 't') flip()
  else if (e.key === 'ArrowLeft') document.querySelector<HTMLAnchorElement>('a[rel=prev]')?.click()
  else if (e.key === 'ArrowRight') document.querySelector<HTMLAnchorElement>('a[rel=next]')?.click()
})
