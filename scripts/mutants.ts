/**
 * Breaks each engine on purpose, one small change at a time, and asks who notices: the claims in the book,
 * or the engine's own tests. Writes data/mutants.json, survivors included.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { type Node, parse } from 'acorn'
import { full } from 'acorn-walk'
import { build, type Plugin } from 'esbuild'
import { rng } from '../engines/rng.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const cache = `${root}.cache/mutants`
/** Each engine and the chapter whose claims rest on it. rng.ts is left out, because every engine uses it. */
const pairs: Record<string, string> = {
  stop: 'stop',
  interlock: 'interlock',
  chain: 'chain',
  sha256: 'chain',
  table: 'total',
  pairs: 'pairs',
  trials: 'attempts',
  style: 'authorship',
  queue: 'queue',
  rings: 'rings',
  beat: 'beat',
  replay: 'replay',
  cells: 'cells',
}
const each = Number(process.argv[2] ?? 30)

type Edit = { from: number; to: number; text: string; what: string }
const swaps: Record<string, string> = {
  '+': '-',
  '-': '+',
  '*': '/',
  '/': '*',
  '<': '<=',
  '<=': '<',
  '>': '>=',
  '>=': '>',
  '===': '!==',
  '!==': '===',
  '&&': '||',
  '||': '&&',
  '%': '*',
  '&': '|',
  '^': '&',
  '>>>': '<<',
}
type Any = Node & Record<string, unknown> & { left: Node; right: Node; operator: string; test: Node; value: unknown }

function edits(js: string): Edit[] {
  const out: Edit[] = []
  full(parse(js, { ecmaVersion: 'latest', sourceType: 'module' }), (node) => {
    const n = node as Any
    if ((n.type === 'BinaryExpression' || n.type === 'LogicalExpression') && swaps[n.operator]) {
      const at = js.indexOf(n.operator, n.left.end)
      out.push({ from: at, to: at + n.operator.length, text: swaps[n.operator]!, what: `${n.operator} becomes ${swaps[n.operator]}` })
    } else if (n.type === 'Literal' && typeof n.value === 'number') out.push({ from: n.start, to: n.end, text: String(n.value + 1), what: `${n.value} becomes ${n.value + 1}` })
    else if (n.type === 'IfStatement' || n.type === 'ConditionalExpression')
      out.push({ from: n.test.start, to: n.test.end, text: `!(${js.slice(n.test.start, n.test.end)})`, what: 'a condition is turned round' })
  })
  return out
}

const swap = (engine: string, code: string): Plugin => ({
  name: 'swap',
  setup: (b) => {
    b.onLoad({ filter: new RegExp(`/engines/${engine}\\.ts$`) }, () => ({ contents: code, loader: 'js' }))
  },
})
const bundle = (entry: string, engine: string, code: string, outfile: string) =>
  build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    plugins: [swap(engine, code)],
    logLevel: 'silent',
    define: { 'import.meta.main': 'false', 'import.meta.url': JSON.stringify(pathToFileURL(entry).href) },
  })
/** The exit code, or null if it was still going after a minute, which counts as noticed. */
const go = (file: string): Promise<number | null> =>
  new Promise((done) => {
    const p = spawn(process.execPath, [file], { stdio: 'ignore' })
    const timer = setTimeout(() => p.kill('SIGKILL'), 60000)
    p.on('exit', (code) => {
      clearTimeout(timer)
      done(code)
    })
  })

rmSync(cache, { recursive: true, force: true })
mkdirSync(cache, { recursive: true })
type Mutant = { engine: string; line: number; code: string; what: string; words: boolean; claims: boolean; tests: boolean }
const all: Mutant[] = []
const jobs: (() => Promise<void>)[] = []
for (const [engine, chapter] of Object.entries(pairs)) {
  const source = readFileSync(`${root}engines/${engine}.ts`, 'utf8')
  // Node blanks the types out and leaves everything else where it was, so lines and columns still match.
  const js = stripTypeScriptTypes(source)
  const lines = source.split('\n')
  const runner = `${cache}/${engine}-runner.ts`
  writeFileSync(runner, `import ${JSON.stringify(`${root}claims/${chapter}.ts`)}\nimport { judge } from ${JSON.stringify(`${root}scripts/judge.ts`)}\nprocess.exit(judge())\n`)
  const test = `${root}engines/${engine === 'sha256' ? 'chain' : engine}.test.ts`
  // The unbroken engine has to pass both, or the study would be measuring something else.
  const [a0, b0] = [`${cache}/${engine}-ok-claims.mjs`, `${cache}/${engine}-ok-tests.mjs`]
  await Promise.all([bundle(runner, engine, js, a0), bundle(test, engine, js, b0)])
  const clean = await Promise.all([go(a0), go(b0)])
  if (clean.some((c) => c !== 0)) throw new Error(`${engine} fails before anything is changed: ${clean}`)
  const u = rng(17)
  const found = edits(js)
    .map((e) => ({ e, k: u() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, each)
  for (const [i, { e }] of found.entries())
    jobs.push(async () => {
      const code = js.slice(0, e.from) + e.text + js.slice(e.to)
      const [a, b] = [`${cache}/${engine}-${i}-claims.mjs`, `${cache}/${engine}-${i}-tests.mjs`]
      await Promise.all([bundle(runner, engine, code, a), bundle(test, engine, code, b)])
      const [claims, tests] = await Promise.all([go(a), go(b)])
      const line = source.slice(0, e.from).split('\n').length
      const text = lines[line - 1]!.trim()
      all.push({ engine, line, code: text.slice(0, 160), what: e.what, words: claims !== 0 && claims !== 2, claims: claims !== 0, tests: tests !== 0 })
      rmSync(a)
      rmSync(b)
      if (all.length % 20 === 0) console.log(`${all.length} of ${jobs.length}`)
    })
}
const waiting = [...jobs]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) await job()
  }),
)
const tally = (ms: Mutant[], engine: string) => ({
  engine,
  made: ms.length,
  words: ms.filter((m) => m.words).length,
  claims: ms.filter((m) => m.claims).length,
  tests: ms.filter((m) => m.tests).length,
  neither: ms.filter((m) => !m.claims && !m.tests).length,
})
all.sort((a, b) => (a.engine < b.engine ? -1 : a.engine > b.engine ? 1 : a.line - b.line || (a.what < b.what ? -1 : 1)))
const result = {
  each,
  engines: Object.keys(pairs).map((e) =>
    tally(
      all.filter((m) => m.engine === e),
      e,
    ),
  ),
  total: tally(all, 'all'),
  mutants: all,
}
writeFileSync(`${root}data/mutants.json`, `${JSON.stringify(result, null, 1)}\n`)
console.table(result.engines)
console.log(result.total)
rmSync(cache, { recursive: true, force: true })
