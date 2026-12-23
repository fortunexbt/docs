/** Formatting, and a memo so that sweeping an assumption never works the same thing out twice. */

export const percent = (v: number, places = 0) => `${(100 * v).toFixed(places)}%`
export const ms = (v: number) => `${v} ms`
export const once = <A extends (number | string)[], R>(f: (...a: A) => R) => {
  const seen = new Map<string, R>()
  return (...a: A): R => {
    const key = a.join()
    if (!seen.has(key)) seen.set(key, f(...a))
    return seen.get(key)!
  }
}
