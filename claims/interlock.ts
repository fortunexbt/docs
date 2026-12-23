import { allRules, type Rules, rules, search } from '../engines/interlock.ts'
import { choice, claim } from './claim.ts'
import { once } from './tools.ts'

export const ruleNames = ['no rule', 'the conflict rule', 'the occupied rule', 'the points rule', 'the approach rule'] as const
export const interlock = { without: choice('interlock.without', 'a rule taken out', ruleNames) }
export const proof = once((without: number) => search(without ? ({ ...allRules, [rules[without - 1]!]: false } as Rules) : allRules))
claim({
  id: 'interlock.proof',
  chapter: 2,
  assume: { without: interlock.without },
  work: ({ without }) => proof(without),
  print: { states: (r) => r.states.toLocaleString('en-GB') },
  say: 'With {without} missing, the search looks at [states] arrangements of levers and trains <and none of them leads to an accident>.',
  holds: (r) => r.accident === null,
  instead: (r) => `and finds an accident ${r.accident!.moves.length} moves away`,
})
