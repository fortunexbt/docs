import assert from 'node:assert/strict'
import { test } from 'node:test'
import { draw, erlangWait, inStation, kingman, levels, line, meanWait, station } from './queue.ts'
import { mean, rng, sd } from './rng.ts'

const near = (a: number, b: number, share: number) => assert.ok(Math.abs(a - b) <= share * b, `${a} against ${b}`)

test('service times have mean 1 and the spread asked for', () => {
  for (const cv of [0.25, 0.5, 1, 1.5]) {
    const u = rng(3)
    const xs = Array.from({ length: 60000 }, () => draw(u(), cv))
    near(mean(xs), 1, 0.02)
    near(sd(xs), cv, 0.04)
  }
})

test('one server agrees with the exact M/M/1 and M/D/1 waits', () => {
  for (const load of [0.5, 0.8]) {
    near(meanWait(station({ jobs: 300000, load })), kingman(load), 0.06)
    near(meanWait(station({ jobs: 300000, load, serviceCv: 0 })), kingman(load, 1, 0), 0.06)
  }
})

test('several servers agree with Erlang', () => {
  assert.ok(Math.abs(erlangWait(0.8, 1) - kingman(0.8)) < 1e-12)
  near(meanWait(station({ jobs: 300000, load: 0.8, servers: 3 })), erlangWait(0.8, 3), 0.06)
  near(meanWait(station({ jobs: 300000, load: 0.9, servers: 5 })), erlangWait(0.9, 5), 0.12)
})

test('clockwork never waits below full load', () => {
  assert.equal(meanWait(station({ jobs: 1000, load: 0.95, arrivalCv: 0, serviceCv: 0 })).toFixed(9), '0.000000000')
})

test("Little's law holds in the simulation, counted both ways", () => {
  const jobs = station({ jobs: 50000, load: 0.75, seed: 8 })
  const end = jobs.at(-1)!.arrive
  const inside = inStation(jobs, 0, end)
  near(inside, (jobs.length / end) * mean(jobs.map((j) => j.end - j.arrive)), 0.01)
})

test('widening a step that is not the limit barely changes the output, and widening the limit does', () => {
  const steps = [{ rate: 1.4 }, { rate: 1.0 }, { rate: 1.6 }]
  const run = (rates: number[]) =>
    line(
      rates.map((rate) => ({ rate })),
      { jobs: 4000, arrivalRate: 1.3, cv: 0.5 },
    )
  const base = run(steps.map((s) => s.rate))
  assert.equal(base.limit, 1)
  near(run([1.4, 1.0, 3.2]).throughput, base.throughput, 0.005)
  assert.ok(run([1.4, 1.3, 1.6]).throughput > base.throughput * 1.15)
  assert.equal(levels(base, 500).length, 3)
  assert.ok(levels(base, 2000)[1]! > 10 * levels(base, 2000)[2]!)
})
