/** Every figure, for the build and the tests. The website loads one chapter at a time instead. */
import * as attempts from './attempts.tsx'
import * as authorship from './authorship.tsx'
import * as beat from './beat.tsx'
import * as cells from './cells.tsx'
import * as chain from './chain.tsx'
import * as interlock from './interlock.tsx'
import * as pairs from './pairs.tsx'
import * as queue from './queue.tsx'
import * as replay from './replay.tsx'
import * as rings from './rings.tsx'
import * as stop from './stop.tsx'
import * as total from './total.tsx'

export const all: Record<string, Record<string, unknown>> = { stop, interlock, chain, total, pairs, attempts, authorship, queue, rings, beat, replay, cells }
