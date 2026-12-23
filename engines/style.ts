/** Burrows's Delta: who wrote this, judged only by how often they use words nobody thinks about. */

export type Author = 'hamilton' | 'madison' | 'jay' | 'joint' | 'disputed'
export type Paper = { no: number; author: Author; total: number; counts: number[] }
export type Corpus = { words: string[]; papers: Paper[] }

/** The twelve papers both men later claimed. Everything else here has an undisputed author or a known pair. */
export const disputed: readonly number[] = [49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 62, 63]

export const tokens = (text: string): string[] => text.toLowerCase().match(/[a-z]+(?:['’][a-z]+)*/g) ?? []

/** Words Mosteller and Wallace leaned on that are too rare to reach the commonest 200. */
export const markers: readonly string[] = ['whilst', 'while', 'enough', 'commonly', 'kind']

/** Reads the Gutenberg text and keeps, for each paper, its length and its counts of the `size` commonest words and the markers. */
export function countWords(book: string, size = 200): Corpus {
  const body = book.slice(book.indexOf('*** START OF'), book.indexOf('*** END OF'))
  const parts = body.split(/^FEDERALIST No\. (\d+)\s*$/m).slice(1)
  const texts = new Map<number, { author: Author; words: string[] }>()
  for (let i = 0; i < parts.length; i += 2) {
    const no = Number(parts[i])
    const text = parts[i + 1]!
    const by = /^(HAMILTON|MADISON|JAY)(, with HAMILTON)?\s*$/m.exec(text)
    const opening = /To the People of the State of New York[:.]?/i.exec(text)
    if (!by || !opening) throw new Error(`cannot read paper ${no}`)
    const words = tokens(text.slice(opening.index + opening[0].length).replace(/^PUBLIUS\.?\s*$/m, ''))
    const author: Author = disputed.includes(no) ? 'disputed' : by[2] ? 'joint' : (by[1]!.toLowerCase() as Author)
    texts.set(no, { author, words })
  }
  const all = new Map<string, number>()
  for (const { words } of texts.values()) for (const w of words) all.set(w, (all.get(w) ?? 0) + 1)
  const words = [...all]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, size)
    .map(([w]) => w)
  words.push(...markers.filter((w) => !words.includes(w)))
  const place = new Map(words.map((w, i) => [w, i]))
  const papers = [...texts]
    .sort((a, b) => a[0] - b[0])
    .map(([no, t]): Paper => {
      const counts = new Array<number>(words.length).fill(0)
      for (const w of t.words) {
        const i = place.get(w)
        if (i !== undefined) counts[i]!++
      }
      return { no, author: t.author, total: t.words.length, counts }
    })
  return { words, papers }
}

export type Verdict = { no: number; hamilton: number; madison: number /** Negative leans to Madison. */; lean: number }

/**
 * Delta for one paper on a chosen set of words. Rates are turned into z-scores across the papers whose
 * author is known, each author's profile is the mean of theirs, and the distance is the mean gap.
 * The paper being judged is always left out of the profiles.
 */
export function judge(corpus: Corpus, paper: Paper, chosen: readonly number[]): Verdict {
  const known = corpus.papers.filter((p) => (p.author === 'hamilton' || p.author === 'madison') && p !== paper)
  let hamilton = 0
  let madison = 0
  let used = 0
  for (const w of chosen) {
    let sum = 0
    let squares = 0
    const by = { hamilton: [0, 0], madison: [0, 0] } as Record<'hamilton' | 'madison', [number, number]>
    for (const p of known) {
      const rate = p.counts[w]! / p.total
      sum += rate
      squares += rate * rate
      const mine = by[p.author as 'hamilton' | 'madison']
      mine[0] += rate
      mine[1]++
    }
    const m = sum / known.length
    const s = Math.sqrt(Math.max(0, squares / known.length - m * m) * (known.length / (known.length - 1)))
    if (s === 0) continue
    const z = (paper.counts[w]! / paper.total - m) / s
    hamilton += Math.abs(z - (by.hamilton[0] / by.hamilton[1] - m) / s)
    madison += Math.abs(z - (by.madison[0] / by.madison[1] - m) / s)
    used++
  }
  if (!used) return { no: paper.no, hamilton: 0, madison: 0, lean: 0 }
  hamilton /= used
  madison /= used
  return { no: paper.no, hamilton, madison, lean: madison - hamilton }
}

/** Uses per thousand words. */
export const rate = (p: Paper, word: number): number => (1000 * p.counts[word]!) / p.total

/** How well one word alone separates the two men: the gap between their average rates over the pooled spread. */
export function separation(corpus: Corpus, word: number): number {
  const of = (author: Author) => corpus.papers.filter((p) => p.author === author).map((p) => rate(p, word))
  const stats = (xs: number[]) => {
    const m = xs.reduce((a, b) => a + b, 0) / xs.length
    return { m, v: xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1) }
  }
  const [h, m] = [stats(of('hamilton')), stats(of('madison'))]
  const spread = Math.sqrt((h.v + m.v) / 2)
  return spread ? (h.m - m.m) / spread : 0
}
