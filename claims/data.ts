import budgetCap from '../data/vendor/budget-cap.json' with { type: 'json' }
import federalist from '../data/vendor/federalist.json' with { type: 'json' }
import frames from '../data/vendor/frames.json' with { type: 'json' }
import tables from '../data/vendor/tables.json' with { type: 'json' }
import type { Corpus } from '../engines/style.ts'

export const corpus = federalist as Corpus
export const flights = frames as { baseline: number[]; candidate: number[] }
export const agentRuns = budgetCap as { tool: string; ms: number; fate: 'answered' | 'refused' | 'after' }[][]
export const wiki = Object.fromEntries((tables as { id: string; rows: string[][] }[]).map((t) => [t.id, t.rows])) as Record<'204_246' | '204_957' | '204_223', string[][]>
