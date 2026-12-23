/** Numbers that appear in the running text. Each is worked out here, so a sentence can't fall out of step with the engine. */

import { style } from '../claims/authorship.ts'
import { screen } from '../claims/cells.ts'
import { corpus, flights, wiki } from '../claims/data.ts'
import { proof } from '../claims/interlock.ts'
import { flight } from '../claims/replay.ts'
import { stop } from '../claims/stop.ts'
import { percent } from '../claims/tools.ts'
import { byClock, late } from '../engines/beat.ts'
import { byteLength, send } from '../engines/cells.ts'
import { rules } from '../engines/interlock.ts'
import { autocorrelation, fps } from '../engines/pairs.ts'
import { parting } from '../engines/replay.ts'
import { leakRate, plan } from '../engines/stop.ts'
import { disputed, judge } from '../engines/style.ts'
import { add, read, write } from '../engines/table.ts'
import { best, luck, universe } from '../engines/trials.ts'

const words = (n: number) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? String(n)
const accidents = rules.map((_, i) => proof(i + 1).accident!.moves.length)
const council = wiki['204_223']
const world = universe(400, 504, 252, {}, 4)
const winner = best(world, 200)
const spread = Math.sqrt(world.seen.reduce((a, s) => a + s * s, 0) / world.seen.length)

const first = (n: number) => Array.from({ length: n }, (_, i) => i)
const known = corpus.papers.filter((p) => p.author === 'hamilton' || p.author === 'madison')
const missed = known.filter((p) => judge(corpus, p, first(style.words.start)).lean < 0 !== (p.author === 'madison'))
const toMadison = (n: number) => corpus.papers.filter((p) => disputed.includes(p.no) && judge(corpus, p, first(n)).lean < 0).length
let allFrom = 200
while (toMadison(allFrom - 5) === disputed.length) allFrom -= 5
const uses = (w: string) => corpus.papers.reduce((a, p) => a + p.counts[corpus.words.indexOf(w)]!, 0)

const [slow, fast] = [flight(60, 1, 0), flight(144, 1, 0)]
let survives = 0
while (!late(byClock(32, 125, { from: 990, to: 990 + survives + 5 }, 25, 200))) survives += 5

const cat = screen('braille', 35)
const blocks = send(null, screen('blocks', 35))
const colours = [...blocks.matchAll(/\x1b\[[34]8;2[^m]*?m/g)].map((m) => m[0].length)
const jumps = [...send(null, cat).matchAll(/\x1b\[\d+;\d+H/g)].map((m) => m[0].length)

export const values: Record<string, string> = {
  'stop.formula': percent((stop.gap.start + stop.effect) / 100),
  'stop.leak': percent(leakRate(plan(6, 100, stop.gap.start, stop.effect), 'checkpoint')),
  'stop.floor': percent(leakRate(plan(6, 100, 0, stop.effect), 'checkpoint')),
  'stop.effect': `${stop.effect} milliseconds`,
  'interlock.states': proof(0).states.toLocaleString('en-GB'),
  'interlock.shortest': words(Math.min(...accidents)),
  'interlock.longest': words(Math.max(...accidents)),
  'total.council': write(add(council.slice(1, -1).map((r) => read(r[1]!)!))),
  'total.councilSays': council.at(-1)![1]!,
  'pairs.gap': Math.abs(fps(flights.candidate) - fps(flights.baseline)).toFixed(1),
  'pairs.alike': percent(autocorrelation(flights.baseline, 1)),
  'trials.typical': spread.toFixed(1),
  'trials.expected': luck(200, 252).toFixed(2),
  'trials.seen': winner.seen.toFixed(2),
  'trials.unseen': winner.unseen.toFixed(2),
  'style.words': String(style.words.start),
  'style.right': String(known.length - missed.length),
  'style.of': String(known.length),
  'style.wrong': missed.map((p) => p.no).join(', '),
  'style.madison': words(toMadison(style.words.start)),
  'style.allFrom': String(allFrom),
  'style.common': String(Math.round(uses('the') / uses('upon'))),
  'beat.survives': String(survives),
  'replay.prints': String(slow.prints.length),
  'replay.looks': words(Math.ceil(Math.log2(slow.prints.length))),
  'replay.parts': (parting(slow.prints, fast.prints) / 10).toFixed(1),
  'cells.all': (100 * Math.round(byteLength(send(null, cat)) / 100)).toLocaleString('en-GB'),
  'cells.colour': String(Math.max(...colours)),
  'cells.jump': `${words(Math.min(...jumps))} to ${words(Math.max(...jumps))}`,
}
