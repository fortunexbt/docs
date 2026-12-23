import { demo, fly } from '../engines/replay.ts'
import { choice, claim, param } from './claim.ts'
import { once } from './tools.ts'

export const replay = {
  method: choice('replay.method', 'the clock', ['a fixed tick', 'the frame time']),
  sparks: choice('replay.sparks', 'the sparks', ['their own dice', 'the game’s dice']),
  fps: param('replay.fps', 'the frame rate', 144, { min: 24, max: 240, step: 12, show: (v) => `${v} FPS` }),
}
export const flight = once((fps: number, method: number, sparks: number) => fly(demo, { fps, fixed: method === 0, shared: sparks === 1 }))
claim({
  id: 'replay.same',
  chapter: 11,
  assume: { method: replay.method, sparks: replay.sparks, fps: replay.fps },
  work: ({ method, sparks, fps }) => {
    const [a, b] = [flight(60, method, sparks), flight(fps, method, sparks)]
    const [p, q] = [a.points.at(-1)!, b.points.at(-1)!]
    return { same: a.prints.every((x, i) => x === b.prints[i]), apart: Math.hypot(p.x - q.x, p.y - q.y) }
  },
  print: {},
  say: 'Record the controls at 60 FPS and play them back at {fps}, with physics driven by {method} and sparks that roll {sparks}, <and the two flights agree to the last bit>.',
  holds: (r) => r.same,
  instead: (r) => `and the ships end ${(r.apart / 0.05).toFixed(1)} ship lengths apart`,
})
