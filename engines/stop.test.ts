import assert from 'node:assert/strict'
import { test } from 'node:test'
import { designs, escaped, leakRate, owner, plan, processTable, run, signal } from './stop.ts'

const p = plan()

test('checking once lets every later effect through', () => {
  const o = run(p, 'once', 30)
  assert.equal(o.halted, null)
  assert.equal(escaped(o), p.steps.length)
})

test('a checkpoint leaks exactly when the stop lands between the look and the end of the act', () => {
  for (let t = 0; t < p.length; t++) {
    const inGap = p.steps.some((s) => s.check < t && t < s.end)
    assert.equal(escaped(run(p, 'checkpoint', t)) > 0, inGap, `press at ${t}`)
  }
})

test('holding the lock through the effect leaks nothing without a reset', () => {
  assert.equal(leakRate(p, 'commit'), 0)
  for (let t = 0; t < p.length; t++) {
    const o = run(p, 'commit', t)
    assert.ok(o.acknowledged - t <= 22, 'a stop never waits longer than one effect')
  }
})

test('a boolean flag forgets a stop that is reset before the next look', () => {
  const between = p.steps[2]!.end + 5
  assert.equal(escaped(run(p, 'commit', between, between + 10)), 3)
  assert.equal(escaped(run(p, 'generation', between, between + 10)), 0)
})

test('the generation design leaks nothing for any stop and any reset', () => {
  for (let t = 0; t < p.length; t += 1) for (let after = 1; after < 260; after += 3) assert.equal(escaped(run(p, 'generation', t, t + after)), 0)
})

test('the designs are ordered: each leaks no more than the one before', () => {
  const rates = designs.map((d) => leakRate(p, d, 30))
  for (let i = 1; i < rates.length; i++) assert.ok(rates[i]! <= rates[i - 1]!, rates.join(' '))
  assert.ok(rates[0]! > rates[1]! && rates[1]! > 0 && rates[2]! > 0 && rates[3] === 0, rates.join(' '))
})

test('process numbers never belong to two processes at once', () => {
  for (let seed = 0; seed < 40; seed++) {
    const table = processTable(seed)
    for (const a of table) for (const b of table) if (a !== b && a.pid === b.pid) assert.ok(a.end <= b.start || b.end <= a.start)
  }
})

test('a bare number eventually signals a stranger, and an identity never does', () => {
  let wrong = 0
  for (let seed = 0; seed < 60; seed++) {
    const table = processTable(seed)
    for (let look = 0; look < 600; look += 37)
      for (let act = look; act < 1000; act += 29)
        for (let pid = 0; pid < 9; pid++) {
          if (signal(table, pid, look, act, false)?.verdict === 'wrong') wrong++
          const safe = signal(table, pid, look, act, true)
          assert.notEqual(safe?.verdict, 'wrong')
          if (safe?.verdict === 'right') assert.equal(safe.hit, owner(table, pid, look))
        }
  }
  assert.ok(wrong > 0)
})
