/**
 * Uses the built site the way a reader does, in both engines, at two sizes, and photographs it.
 * node test/drive.ts [chromium|webkit] [desktop|phone] [folder for pictures]
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { type BrowserContextOptions, chromium, type Page, webkit } from 'playwright'
import lock from '../claims/claims.lock.json' with { type: 'json' }

const root = fileURLToPath(new URL('..', import.meta.url))
const [engine = 'chromium', size = 'desktop', folder] = process.argv.slice(2)
const port = 47320 + (engine === 'webkit' ? 1 : 0) + (size === 'phone' ? 2 : 0)
const origin = `http://127.0.0.1:${port}`
const shapes: Record<string, BrowserContextOptions> = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}
const phone = size === 'phone'
const kept = lock as Record<string, { truth: Record<string, string> }>
const problems: string[] = []
const expect = (ok: boolean, what: string) => {
  if (!ok) problems.push(what)
}

const server = spawn(process.execPath, [`${root}build/dev.ts`, String(port), '--no-build', '--no-watch'], { stdio: 'ignore' })
for (let i = 0; i < 80; i++) {
  if (
    await fetch(origin).then(
      (r) => r.ok,
      () => false,
    )
  )
    break
  await new Promise((r) => setTimeout(r, 250))
}
const browser = await (engine === 'webkit' ? webkit : chromium).launch()
async function visit(path: string, options: BrowserContextOptions = {}): Promise<Page> {
  const page = await (await browser.newContext({ ...shapes[size], ...options })).newPage()
  page.on('pageerror', (e) => problems.push(`${path}: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && !(path === '/404' && m.text().includes('404')) && problems.push(`${path}: ${m.text()}`))
  await page.goto(origin + path)
  return page
}
/** Scrolls the whole page so that every island has had its chance to wake. */
async function wake(page: Page) {
  const tall = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < tall; y += 600) {
    await page.evaluate((to) => scrollTo(0, to), y)
    await page.waitForTimeout(60)
  }
  await page
    .waitForFunction(() => [...document.querySelectorAll('.island')].every((e) => (e as HTMLElement).dataset.live !== undefined), null, { timeout: 30000 })
    .catch(() => problems.push(`${page.url()}: some figures never woke`))
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForTimeout(400)
}
if (folder) mkdirSync(folder, { recursive: true })
const photo = async (page: Page, name: string, fullPage = false) => {
  if (folder) await page.screenshot({ path: `${folder}/${name}-${engine}-${size}.jpg`, type: 'jpeg', quality: fullPage ? 62 : 90, fullPage, scale: fullPage ? 'css' : 'device' })
}

try {
  const slugs = readdirSync(`${root}book/chapters`).map((f) => f.replace(/^\d+-|\.md$/g, ''))
  const paths = ['/', ...slugs.map((s) => `/${s}`), '/projects', '/projects/switchyard', '/projects/tablebeam', '/checks', '/404']
  let checked = 0
  for (const path of paths) {
    const page = await visit(path)
    await page.waitForTimeout(700)
    const name = path === '/' ? 'cover' : path.slice(1).replaceAll('/', '-')
    await photo(page, name)
    await wake(page)
    // `main` clips its overflow, so the document's own width can't show this. Ask the elements, except inside something that scrolls.
    const over = await page.evaluate(() => {
      const scrolls = (e: Element | null): boolean => !!e && (/auto|scroll/.test(getComputedStyle(e).overflowX) || scrolls(e.parentElement))
      const wide = [...document.querySelectorAll('main :is(p, h1, h2, h3, ul, dl, pre, table, figure, svg, button, input)')].filter((e) => !scrolls(e.parentElement))
      return Math.ceil(Math.max(document.documentElement.scrollWidth, ...wide.map((e) => e.getBoundingClientRect().right)) - innerWidth - 0.5)
    })
    expect(over <= 0, `${path} is ${over} px wider than the screen`)
    // Each claim is pushed to both ends of its range, and the page has to agree with the build about whether it holds.
    for (const el of await page.locator('.island[data-claim]').all()) {
      const id = (await el.getAttribute('data-claim'))!
      const grips = el.locator('.grab')
      for (let i = 0; i < (await grips.count()); i++) {
        const slot = (await grips.nth(i).getAttribute('data-slot'))!
        const truth = kept[id]!.truth[slot]!
        await grips.nth(i).focus()
        for (const [key, at] of [
          ['Home', 0],
          ['End', truth.length - 1],
        ] as const) {
          await page.keyboard.press(key)
          await page.waitForTimeout(40)
          const holds = !(await el.locator('.claim').evaluate((c) => c.classList.contains('broken')))
          expect(holds === (truth[at] === '1'), `${id}: with ${slot} at ${key} the page says ${holds} and the build says ${!holds}`)
          checked++
        }
        // The button is there only if the last key moved the number away from where it is printed.
        const back = el.getByRole('button', { name: 'Put it back' })
        if (await back.count()) await back.click()
      }
      expect(!(await el.locator('.claim').evaluate((c) => c.classList.contains('broken'))), `${id} is still broken after being put back`)
    }
    // Last, because a full-page picture leaves a phone's page scrolled out of place.
    await photo(page, `${name}-full`, true)
    await page.context().close()
  }
  expect(checked > 50, `only ${checked} ends of claims were checked`)

  // The cover: drag until the sentence breaks, copy the link, and arrive at the same broken sentence.
  let page = await visit('/')
  await page.waitForFunction(() => document.querySelector('[data-big][data-live]'))
  const track = page.locator('[data-big] .track')
  const box = (await track.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.6, box.y + 22)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.08, box.y + 22, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(300)
  expect((await page.locator('[data-big] .broken').count()) === 1, 'dragging the cover claim to the left did not break it')
  await photo(page, 'cover-broken')
  await page.getByRole('button', { name: 'Copy a link to this' }).first().click()
  await page.waitForTimeout(100)
  const [link, says] = [await page.evaluate(() => location.pathname + location.hash), await page.locator('[data-big] p').first().textContent()]
  await page.context().close()
  page = await visit(link)
  await page.waitForFunction(() => document.querySelector('[data-big][data-live]'))
  await page.waitForTimeout(300)
  expect((await page.locator('[data-big] p').first().textContent()) === says, `the link ${link} did not bring the same sentence back`)

  // Search, theme and keys.
  await page.locator('[data-do=search]').click()
  await page.getByRole('searchbox').fill('kidney')
  await page.waitForFunction(() => document.querySelectorAll('.search li').length > 0)
  await photo(page, 'search')
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/rings/)
  const before = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  await page.locator('[data-do=theme]').click()
  expect((await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)) !== before, 'the theme button changed nothing')
  await page.evaluate(() => (document.activeElement as HTMLElement).blur())
  await page.keyboard.press('ArrowRight')
  await page.waitForURL(/\/beat$/)
  await page.waitForTimeout(700)
  await photo(page, 'beat-dark')
  await page.context().close()

  for (const path of ['/', '/queue', '/chain']) {
    const night = await visit(path, { colorScheme: 'dark' })
    await wake(night)
    await photo(night, `${path === '/' ? 'cover' : path.slice(1)}-night`)
    await night.context().close()
  }

  // Nothing moves by itself for a reader who asked for that.
  const calm = await visit('/queue', { reducedMotion: 'reduce' })
  await calm.waitForTimeout(900)
  const drawn = () => calm.locator('.figure').first().innerHTML()
  const then = await drawn()
  await calm.waitForTimeout(700)
  expect(then === (await drawn()), 'the queue moves with reduced motion on')
  await calm.context().close()

  // Every page can be read without scripts.
  const bare = await visit('/queue', { javaScriptEnabled: false })
  expect(/longer|wait/.test((await bare.locator('.claim').first().textContent()) ?? ''), 'the claim is missing without JavaScript')
  expect((await bare.locator('.figure svg').first().locator(':scope *').count()) > 20, 'the drawing is missing without JavaScript')
  await photo(bare, 'queue-no-script')
  await bare.context().close()

  if (phone) {
    const small = await visit('/')
    const tiny = await small.evaluate(() =>
      [...document.querySelectorAll('button, .edge a, .bar a, .track, .pick button')]
        .filter((e) => {
          const b = e.getBoundingClientRect()
          return b.height > 0 && b.height < 43.5 && !e.closest('dialog')
        })
        .map((e) => `${e.className || e.tagName} ${e.textContent?.slice(0, 20)}`),
    )
    expect(!tiny.length, `too small to touch: ${tiny.join('; ')}`)
    await small.context().close()
  }
  if (engine === 'chromium' && !phone) {
    // The picture that links to the manual carry.
    const card = await visit('/', { viewport: { width: 1200, height: 630 } })
    await card.waitForTimeout(900)
    if (folder) await card.screenshot({ path: `${folder}/card.png` })
    await card.context().close()
    const paper = await visit('/queue')
    await wake(paper)
    if (folder) await paper.pdf({ path: `${folder}/queue.pdf`, format: 'A4', preferCSSPageSize: true })
    await paper.context().close()
  }
  console.log(`${engine} ${size}: ${paths.length} pages, ${checked} ends of claims`)
} catch (e) {
  const open = browser.contexts().flatMap((c) => c.pages())
  problems.push(`${(e as Error).message} on ${open.map((p) => p.url()).join(', ')}`)
} finally {
  await browser.close()
  server.kill()
}
for (const p of problems) console.error(`  ${p}`)
console.log(`${problems.length} problems`)
process.exitCode = problems.length ? 1 : 0
