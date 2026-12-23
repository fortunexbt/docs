import { leakRate, plan, processTable, signal } from '../engines/stop.ts'
import { claim, param } from './claim.ts'
import { agentRuns } from './data.ts'
import { ms, once, percent } from './tools.ts'

export const stop = {
  gap: param('stop.gap', 'the time between looking and acting', 26, { min: 0, max: 60, step: 2, show: ms }),
  effect: 22,
  press: param('stop.press', 'the moment you press', 332, { min: 0, max: 618, step: 2, show: ms }),
  again: param('stop.again', 'the moment you press', 352, { min: 0, max: 558, step: 2, show: ms }),
  reset: param('stop.reset', 'the reset', 60, { min: 2, max: 120, step: 2, show: ms }),
  wait: param('stop.wait', 'the wait', 300, { min: 0, max: 400, step: 20, show: ms }),
  grace: param('stop.grace', 'the allowance', 0, { min: 0, max: 1000, step: 25, show: ms }),
}
claim({
  id: 'stop.gap',
  chapter: 1,
  assume: { gap: stop.gap },
  work: ({ gap }) => leakRate(plan(6, 100, gap, stop.effect), 'checkpoint'),
  print: { leak: (r) => percent(r) },
  say: 'If the code looks for a stop {gap} before each step it takes, a stop pressed at a random moment is too late [leak] of the time, <more than one press in three>.',
  holds: (r) => r > 1 / 3,
  instead: () => 'one press in three or fewer',
})
claim({
  id: 'stop.zombie',
  chapter: 1,
  assume: { reset: stop.reset },
  work: ({ reset }) => ({ flag: leakRate(plan(), 'commit', reset), generation: leakRate(plan(), 'generation', reset) }),
  print: { flag: (r) => percent(r.flag, 1), generation: (r) => percent(r.generation) },
  say: 'Press stop, clear it {reset} later, and an on/off flag brings [flag] of the stopped calls back to life, <where a counter brings back [generation]>.',
  holds: (r) => r.flag > 0 && r.generation === 0,
  instead: () => 'and here the flag does as well as a counter, because every call looked while the stop was on',
})
const strangers = once((wait: number) => {
  let asked = 0
  let wrong = 0
  for (let seed = 0; seed < 40; seed++) {
    const table = processTable(seed)
    for (const p of table) {
      const verdict = p.start + 1 + wait < 950 && signal(table, p.pid, p.start + 1, p.start + 1 + wait, false)?.verdict
      if (!verdict) continue
      asked++
      if (verdict === 'wrong') wrong++
    }
  }
  return wrong / asked
})
claim({
  id: 'stop.stranger',
  chapter: 1,
  assume: { wait: stop.wait },
  work: ({ wait }) => strangers(wait),
  print: { wrong: (r) => percent(r) },
  say: 'On the little machine below, a process number looked up {wait} ago now belongs to a stranger [wrong] of the time, <more often than one time in four>.',
  holds: (r) => r > 0.25,
  instead: () => 'one time in four or less often',
})
claim({
  id: 'stop.agent',
  chapter: 1,
  assume: { grace: stop.grace },
  work: ({ grace }) =>
    agentRuns.filter((r) => {
      const refused = r.find((c) => c.fate === 'refused')!.ms
      return r.some((c) => c.fate === 'after' && c.ms - refused > grace)
    }).length,
  print: { runs: (r) => `${r}`, of: () => `${agentRuns.length}` },
  say: 'Counting calls sent more than {grace} after the refusal, the agent asked for another tool in [runs] of [of] recorded runs, <which is every one>.',
  holds: (r) => r === agentRuns.length,
  instead: (r) => (r ? 'which is not every one' : 'which is none'),
})
