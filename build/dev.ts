/** Serves dist/ the way Vercel does, and rebuilds when a file changes. Pass a port, or it picks 47312. */
import { existsSync, readFileSync, watch } from 'node:fs'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { site } from './build.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const port = Number(process.argv[2] ?? 47312)
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.png': 'image/png',
}
if (!process.argv.includes('--no-build')) await site()
if (!process.argv.includes('--no-watch')) {
  let timer: NodeJS.Timeout | undefined
  for (const dir of ['book', 'build', 'claims', 'client', 'engines', 'figures', 'assets', 'data'])
    watch(root + dir, { recursive: true }, () => {
      clearTimeout(timer)
      timer = setTimeout(() => site().then(() => console.log('rebuilt'), console.error), 150)
    })
}
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname)
  const file = [path === '/' ? '/index.html' : path, `${path}.html`].map((p) => `${root}dist${p}`).find((p) => !p.includes('..') && extname(p) && existsSync(p))
  res.writeHead(file ? 200 : 404, { 'content-type': types[extname(file ?? '.html')] ?? 'application/octet-stream', 'cache-control': 'no-store' })
  res.end(readFileSync(file ?? `${root}dist/404.html`))
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))
