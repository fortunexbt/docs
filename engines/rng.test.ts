import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mean, normal, phi, probit, quantile, rng, sd } from './rng.ts'

test('the generator is pinned', () => {
  const u = rng(1)
  assert.deepEqual(
    [u(), u(), u()].map((x) => Math.round(x * 1e6)),
    PINNED,
  )
})
const PINNED = [18408, 259546, 8938]

test('phi matches published values', () => {
  for (const [x, p] of [
    [0, 0.5],
    [1, 0.8413447460685429],
    [1.96, 0.9750021048517795],
    [-3, 0.0013498980316300933],
    [5, 0.9999997133484281],
  ] as const)
    assert.ok(Math.abs(phi(x) - p) < 1e-13, `phi(${x}) = ${phi(x)}`)
})

test('probit inverts phi', () => {
  for (const p of [1e-9, 1e-4, 0.01, 0.2, 0.5, 0.77, 0.999, 1 - 1e-7]) assert.ok(Math.abs(phi(probit(p)) - p) < 1e-12)
})

test('normals have the right mean and spread', () => {
  const u = rng(7)
  const xs = Array.from({ length: 40000 }, () => normal(u))
  assert.ok(Math.abs(mean(xs)) < 0.015)
  assert.ok(Math.abs(sd(xs) - 1) < 0.012)
  assert.ok(
    Math.abs(
      quantile(
        xs.sort((a, b) => a - b),
        0.975,
      ) - 1.96,
    ) < 0.04,
  )
})
