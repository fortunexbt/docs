import { byClock, drummer, late, score } from '../engines/beat.ts'
import { claim, param } from './claim.ts'
import { ms } from './tools.ts'

export const beat = {
  /** The made-up drummer whose measured faults come out closest to the true ones. */
  seed: 135,
  freeze: param('beat.freeze', 'the freeze', 180, { min: 0, max: 400, step: 5, show: ms }),
  ahead: param('beat.ahead', 'the window', 200, { min: 25, max: 400, step: 25, show: ms }),
  bias: param('beat.bias', 'the lean', -14, { min: -40, max: 40, step: 1, show: (v) => (v === 0 ? 'dead on the beat' : `${Math.abs(v)} ms ${v < 0 ? 'early' : 'late'}`) }),
  scatter: param('beat.scatter', 'the scatter', 16, { min: 2, max: 60, step: 2, show: ms }),
}
claim({
  id: 'beat.freeze',
  chapter: 10,
  assume: { freeze: beat.freeze, ahead: beat.ahead },
  work: ({ freeze, ahead }) => late(byClock(32, 125, { from: 990, to: 990 + freeze }, 25, ahead)),
  print: { late: (r) => (r ? `${r}` : 'no') },
  say: 'A page that freezes for {freeze} while it hands notes over {ahead} ahead plays [late] notes late, <and nobody hears the freeze>.',
  holds: (r) => r === 0,
  instead: () => 'and everybody hears it',
})
claim({
  id: 'beat.taps',
  chapter: 10,
  assume: { scatter: beat.scatter },
  work: ({ scatter }) => {
    const s = score(drummer(16, -14, 0, scatter, beat.seed))
    return { ...s, doubt: (1.96 * s.scatter) / Math.sqrt(s.n) }
  },
  print: { bias: (r) => `${Math.abs(r.bias).toFixed(0)} ms ${r.bias < 0 ? 'early' : 'late'}`, doubt: (r) => `${r.doubt.toFixed(0)} ms` },
  say: 'Sixteen taps from a drummer who scatters by {scatter} come out [bias] on average, give or take [doubt], <so the lean is real>.',
  holds: (r) => Math.abs(r.bias) > r.doubt,
  instead: () => 'so the lean could be luck',
})
