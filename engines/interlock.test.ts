import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allRules, apply, refuse, rules, search, start, trainMoves } from './interlock.ts'

test('with every rule in place no order of moves reaches an accident', () => {
  const proof = search(allRules)
  assert.equal(proof.accident, null)
  assert.ok(proof.states > 500, `${proof.states} states`)
})

for (const rule of rules)
  test(`taking out the ${rule} rule alone allows an accident`, () => {
    const without = { ...allRules, [rule]: false }
    const { accident } = search(without)
    assert.ok(accident)
    // Replaying the moves from the start reproduces it, and no lever in it was refused under the weaker rules.
    let s = start()
    let hazard = null
    for (const move of accident.moves) {
      assert.equal(hazard, null)
      assert.equal(refuse(s, move, without), null)
      const r = apply(s, move)
      s = r.state
      hazard = r.hazard
    }
    assert.deepEqual(hazard, accident.hazard)
    // The full rules refuse at least one of those moves.
    s = start()
    assert.ok(
      accident.moves.some((move) => {
        const no = refuse(s, move, allRules)?.rule === rule
        const unoffered = move.kind === 'arrive' && !trainMoves(s, allRules).some((m) => m.kind === 'arrive' && m.train === move.train)
        s = apply(s, move).state
        return no || (rule === 'conflict' && unoffered)
      }),
    )
  })

test('the junction is not safe by being stuck: every train can get through', () => {
  // Greedy signaller: clear whatever is allowed, let trains run, swing the points when nothing else moves.
  let s = start()
  const pull = (move: Parameters<typeof apply>[1]) => {
    assert.equal(refuse(s, move, allRules), null)
    const r = apply(s, move)
    assert.equal(r.hazard, null)
    s = r.state
  }
  const drive = (train: number, moves: number) => {
    for (let i = 0; i < moves; i++) pull({ kind: 'advance', train })
  }
  pull({ kind: 'arrive', train: 0 })
  pull({ kind: 'arrive', train: 1 })
  pull({ kind: 'clear', route: 'a' })
  pull({ kind: 'clear', route: 'c' })
  pull({ kind: 'pass', train: 0 })
  pull({ kind: 'pass', train: 1 })
  drive(0, 3)
  drive(1, 3)
  pull({ kind: 'arrive', train: 2 })
  pull({ kind: 'points' })
  pull({ kind: 'clear', route: 'e' })
  pull({ kind: 'pass', train: 2 })
  drive(2, 4)
  assert.ok(s.trains.every((t) => t.stage === 'gone'))
})
