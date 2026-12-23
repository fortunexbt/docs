/** Finding the rows of a table that add up other rows, in exact decimal arithmetic. */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',' || c === '\n') {
      rows.at(-1)!.push(cell)
      cell = ''
      if (c === '\n') rows.push([])
    } else if (c !== '\r') cell += c
  }
  if (cell || rows.at(-1)!.length) rows.at(-1)!.push(cell)
  return rows.filter((r) => r.length)
}

/** A decimal as an integer and a power of ten, so 0.1 + 0.2 is exactly 0.3. */
export type Exact = { units: bigint; places: number }

/** Reads 1808, 1,808, 3.0 and -4. Anything else is null: a refusal, never a guess. */
export function read(text: string): Exact | null {
  const t = text.trim()
  if (!/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(t)) return null
  const [whole, part = ''] = t.replaceAll(',', '').split('.')
  return { units: BigInt(whole! + part), places: part.length }
}

const at = (x: Exact, places: number) => x.units * 10n ** BigInt(places - x.places)

export function add(xs: readonly Exact[]): Exact {
  const places = Math.max(0, ...xs.map((x) => x.places))
  return { units: xs.reduce((sum, x) => sum + at(x, places), 0n), places }
}
export const same = (a: Exact, b: Exact): boolean => at(a, Math.max(a.places, b.places)) === at(b, Math.max(a.places, b.places))

export function write(x: Exact): string {
  const sign = x.units < 0n ? '-' : ''
  const digits = (x.units < 0n ? -x.units : x.units).toString().padStart(x.places + 1, '0')
  const whole = digits.slice(0, digits.length - x.places).replace(/\B(?=(\d{3})+$)/g, ',')
  return sign + whole + (x.places ? `.${digits.slice(-x.places)}` : '')
}

export type Evidence = 'label' | 'sum'
export type Suspect = { row: number; evidence: Evidence[] }

/**
 * Tablebeam's rule. A row is suspect if a cell reads Total, Totals or Grand total, or if its value equals
 * the sum of every other row and at least three of those are not zero.
 */
export function suspects(rows: readonly string[][], column: number): Suspect[] {
  const values = rows.map((r) => read(r[column] ?? ''))
  const found: Suspect[] = []
  const nonzero = values.filter((v) => v && v.units !== 0n).length
  for (const [row, cells] of rows.entries()) {
    const evidence: Evidence[] = []
    if (cells.some((c) => /^(grand\s+)?totals?\W*$/i.test(c.trim()))) evidence.push('label')
    const value = values[row]
    const others = values.filter((v, i): v is Exact => v !== null && i !== row)
    if (value && value.units !== 0n && nonzero >= 4 && same(value, add(others))) evidence.push('sum')
    if (evidence.length) found.push({ row, evidence })
  }
  return found
}

export type Group = { row: number; parts: number[] }

/**
 * Nested subtotals. Reads down the column with a stack: when a value equals the sum of the last two or more
 * rows still on the stack, it closes that group and takes their place. The longest run that fits wins.
 */
export function subtotals(values: readonly Exact[]): Group[] {
  const stack: number[] = []
  const groups: Group[] = []
  for (const [row, value] of values.entries()) {
    let sum: Exact = { units: 0n, places: 0 }
    let take = 0
    for (let k = 1; k <= stack.length; k++) {
      sum = add([sum, values[stack[stack.length - k]!]!])
      if (k >= 2 && value.units !== 0n && same(sum, value)) take = k
    }
    if (take) groups.push({ row, parts: stack.splice(stack.length - take, take) })
    stack.push(row)
  }
  return groups
}

/**
 * The chance that a column of random whole numbers from 0 to `max`, with no total in it, passes the sum test
 * anyway. Exact: it counts the ways the other rows can add up to one row, by dynamic programming.
 */
export function coincidence(rows: number, max: number): number {
  // ways[k][s] is the chance that the rows so far add to s with k of them not zero (3 means three or more).
  let ways = Array.from({ length: 4 }, () => new Float64Array(max + 1))
  ways[0]![0] = 1
  const each = 1 / (max + 1)
  for (let r = 1; r < rows; r++) {
    const next = Array.from({ length: 4 }, () => new Float64Array(max + 1))
    for (let k = 0; k < 4; k++) {
      let running = 0
      for (let s = 0; s <= max; s++) {
        next[k]![s]! += ways[k]![s]! * each
        next[Math.min(3, k + 1)]![s]! += running * each
        running += ways[k]![s]!
      }
    }
    ways = next
  }
  // Only one row can equal the sum of the others when three others are above zero, so the cases add.
  return rows * ways[3]!.reduce((a, b) => a + b, 0) * each
}
