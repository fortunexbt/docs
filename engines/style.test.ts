import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { type Corpus, disputed, judge, rate, separation, tokens } from './style.ts'

const corpus = JSON.parse(readFileSync(new URL('../data/vendor/federalist.json', import.meta.url), 'utf8')) as Corpus
const first = (n: number) => Array.from({ length: n }, (_, i) => i)
const word = (w: string) => corpus.words.indexOf(w)
const known = corpus.papers.filter((p) => p.author === 'hamilton' || p.author === 'madison')

test('all 85 papers are read and credited as the edition credits them', () => {
  assert.equal(corpus.papers.length, 85)
  const count = (a: string) => corpus.papers.filter((p) => p.author === a).length
  assert.deepEqual(['hamilton', 'madison', 'jay', 'joint', 'disputed'].map(count), [51, 14, 5, 3, 12])
})

test('tokens keep apostrophes and ignore case and digits', () => {
  assert.deepEqual(tokens("The People's 1787 CONVENTION, isn't"), ['the', "people's", 'convention', "isn't"])
})

test('upon is the word that gives Hamilton away', () => {
  const by = corpus.words.map((_, w) => Math.abs(separation(corpus, w)))
  assert.equal(corpus.words[by.indexOf(Math.max(...by))], 'upon')
  const mean = (a: string) => {
    const ps = corpus.papers.filter((p) => p.author === a)
    return ps.reduce((s, p) => s + rate(p, word('upon')), 0) / ps.length
  }
  assert.ok(mean('hamilton') > 2.5 && mean('madison') < 0.5, `${mean('hamilton')} ${mean('madison')}`)
})

test('leave-one-out accuracy on the 65 undisputed papers', () => {
  const right = known.filter((p) => judge(corpus, p, first(75)).lean < 0 === (p.author === 'madison')).length
  assert.equal(right, 64)
})

test('eleven of the twelve disputed papers go to Madison at 75 words, and the exception is No. 55', () => {
  const verdicts = corpus.papers.filter((p) => disputed.includes(p.no)).map((p) => judge(corpus, p, first(75)))
  assert.deepEqual(
    verdicts.filter((v) => v.lean >= 0).map((v) => v.no),
    [55],
  )
  assert.ok(corpus.papers.filter((p) => disputed.includes(p.no)).every((p) => judge(corpus, p, first(200)).lean < 0))
})

test('a judged paper never trains its own profile', () => {
  for (const p of known.slice(0, 8)) {
    const without = { ...corpus, papers: corpus.papers.filter((q) => q !== p) }
    assert.deepEqual(judge(corpus, p, first(40)), judge(without, p, first(40)))
  }
})
