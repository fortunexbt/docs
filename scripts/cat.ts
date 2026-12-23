/** Works out the cat's surface once and packs it into bytes, so no browser has to. */
import { writeFileSync } from 'node:fs'
import { skin } from '../engines/cells.ts'

const points = skin(8000)
// Positions span about 1.2 either way, normals and darkness 1.
const packed = Int8Array.from(points, (v, i) => Math.round(v * (i % 7 < 3 ? 100 : 127)))
writeFileSync(new URL('../data/cat.json', import.meta.url), JSON.stringify(Buffer.from(packed.buffer).toString('base64')))
console.log(`${points.length / 7} points, ${packed.length} bytes`)
