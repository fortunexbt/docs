/** Builds the whole site into dist/. */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = `${root}dist`
const jsx = { jsx: 'automatic', jsxImportSource: 'preact' } as const

export async function site(): Promise<number> {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(`${out}/fonts`, { recursive: true })
  const client = await build({
    ...jsx,
    entryPoints: [`${root}client/main.ts`, `${root}client/book.css`],
    bundle: true,
    splitting: true,
    format: 'esm',
    target: ['es2022', 'safari17'],
    minify: true,
    outdir: `${out}/assets`,
    entryNames: '[name]-[hash]',
    chunkNames: '[name]-[hash]',
    external: ['/fonts/*'],
    metafile: true,
    legalComments: 'none',
  })
  const named = (ext: string) =>
    `/${Object.keys(client.metafile.outputs)
      .find((f) => client.metafile.outputs[f]!.entryPoint?.endsWith(ext))!
      .replace(/^.*dist\//, '')}`
  const assets = { css: named('book.css'), js: named('main.ts') }

  await build({
    ...jsx,
    entryPoints: [`${root}build/pages.tsx`],
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    outfile: `${root}.cache/pages.mjs`,
    define: { 'import.meta.url': JSON.stringify(pathToFileURL(`${root}build/pages.tsx`).href), 'import.meta.main': 'false' },
    logLevel: 'error',
  })
  const { build: pages, origin } = (await import(`${root}.cache/pages.mjs?${Date.now()}`)) as typeof import('./pages.tsx')
  const all = pages(assets)
  for (const p of all) {
    const file = `${out}${p.path === '/' ? '/index' : p.path}.html`
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, p.html)
  }
  writeFileSync(`${out}/search.json`, JSON.stringify(all.flatMap((p) => p.search)))
  writeFileSync(
    `${out}/sitemap.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all
      .filter((p) => p.path !== '/404')
      .map((p) => `<url><loc>${origin}${p.path === '/' ? '/' : p.path}</loc></url>`)
      .join('\n')}\n</urlset>\n`,
  )
  writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
  const fonts = {
    piazzolla: '@fontsource-variable/piazzolla/files/piazzolla-latin-opsz-normal.woff2',
    'piazzolla-italic': '@fontsource-variable/piazzolla/files/piazzolla-latin-opsz-italic.woff2',
    b612: '@fontsource/b612/files/b612-latin-400-normal.woff2',
    'b612-bold': '@fontsource/b612/files/b612-latin-700-normal.woff2',
    'b612-mono': '@fontsource/b612-mono/files/b612-mono-latin-400-normal.woff2',
    'stix-math': '@fontsource/stix-two-math/files/stix-two-math-latin-400-normal.woff2',
  }
  for (const [name, path] of Object.entries(fonts)) cpSync(`${root}node_modules/${path}`, `${out}/fonts/${name}.woff2`)
  for (const [name, dir] of [
    ['piazzolla', '@fontsource-variable/piazzolla'],
    ['b612', '@fontsource/b612'],
    ['b612-mono', '@fontsource/b612-mono'],
    ['stix-math', '@fontsource/stix-two-math'],
  ])
    cpSync(`${root}node_modules/${dir}/LICENSE`, `${out}/fonts/${name}-licence.txt`)
  cpSync(`${root}assets`, out, { recursive: true })
  return all.length
}

if (import.meta.main) {
  const t = performance.now()
  console.log(`${await site()} pages in ${((performance.now() - t) / 1000).toFixed(1)} s`)
}
