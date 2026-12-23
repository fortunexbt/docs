/** SHA-256 (FIPS 180-4), written out so a figure can recompute a chain on every keystroke without awaiting. */

const K = new Uint32Array(64)
const H0 = new Uint32Array(8)
{
  // The constants are the fractional bits of the cube and square roots of the first primes.
  const primes: number[] = []
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n)
  const frac = (x: number) => Math.floor((x - Math.floor(x)) * 4294967296)
  primes.forEach((p, i) => {
    K[i] = frac(Math.cbrt(p))
    if (i < 8) H0[i] = frac(Math.sqrt(p))
  })
}

/** `rounds` is 64 in the standard. Fewer rounds are broken, and chapter 3 shows how. */
export function sha256(message: Uint8Array, rounds = 64): Uint8Array {
  const bits = message.length * 8
  const padded = new Uint8Array((((message.length + 8) >> 6) + 1) << 6)
  padded.set(message)
  padded[message.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(bits / 4294967296))
  view.setUint32(padded.length - 4, bits >>> 0)
  const h = H0.slice()
  const w = new Uint32Array(64)
  const rot = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let at = 0; at < padded.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rot(w[i - 15]!, 7) ^ rot(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3)
      const s1 = rot(w[i - 2]!, 17) ^ rot(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10)
      w[i] = w[i - 16]! + s0 + w[i - 7]! + s1
    }
    let [a, b, c, d, e, f, g, j] = h as unknown as [number, number, number, number, number, number, number, number]
    for (let i = 0; i < rounds; i++) {
      const t1 = (j + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) | 0
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      j = g
      g = f
      f = e
      e = (d + t1) | 0
      d = c
      c = b
      b = a
      a = (t1 + t2) | 0
    }
    for (const [i, x] of [a, b, c, d, e, f, g, j].entries()) h[i]! += x
  }
  const out = new Uint8Array(32)
  const v = new DataView(out.buffer)
  for (const [i, x] of h.entries()) v.setUint32(i * 4, x)
  return out
}

export const hex = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
