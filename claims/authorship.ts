import { disputed, judge } from '../engines/style.ts'
import { choice, claim, param } from './claim.ts'
import { corpus } from './data.ts'
import { once } from './tools.ts'

export const markers = ['upon', 'on', 'there', 'to', 'by', 'and', 'the', 'of', 'whilst', 'enough'] as const
export const style = {
  words: param('style.words', 'the number of words', 75, { min: 5, max: 200, step: 5 }),
  word: choice('style.word', 'the word', markers),
}
const firstWords = (n: number) => Array.from({ length: n }, (_, i) => i)
const undisputed = corpus.papers.filter((p) => p.author === 'hamilton' || p.author === 'madison')
const contested = corpus.papers.filter((p) => disputed.includes(p.no))
const attribute = once((words: string) => {
  const chosen = words.split(' ').map(Number)
  return {
    madison: contested.filter((p) => judge(corpus, p, chosen).lean < 0).length,
    right: undisputed.filter((p) => judge(corpus, p, chosen).lean < 0 === (p.author === 'madison')).length,
  }
})
claim({
  id: 'style.words',
  chapter: 7,
  assume: { words: style.words },
  work: ({ words }) => attribute(firstWords(words).join(' ')),
  print: { right: (r) => `${r.right}`, of: () => `${undisputed.length}`, madison: (r) => `${r.madison}` },
  say: 'Judged on the {words} commonest words, [right] of [of] papers with a known author are placed correctly and [madison] of the 12 disputed ones go to Madison, <one short of all of them>.',
  holds: (r) => r.madison === 11,
  instead: (r) => (r.madison === 12 ? 'which is all of them' : `${12 - r.madison} short of all of them`),
})
claim({
  id: 'style.word',
  chapter: 7,
  assume: { word: style.word },
  work: ({ word }) => attribute(String(corpus.words.indexOf(markers[word]!))),
  print: { madison: (r) => `${r.madison}`, right: (r) => `${r.right}`, of: () => `${undisputed.length}` },
  say: 'Judged on “{word}” and nothing else, [madison] of the 12 disputed papers go to Madison, <and nine in ten papers with a known author are placed correctly>.',
  holds: (r) => r.madison === 12 && r.right / undisputed.length >= 0.9,
  instead: (r) => `but only ${r.right} of ${undisputed.length} papers with a known author are placed correctly`,
})
