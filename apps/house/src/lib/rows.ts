import type { TableName, Tables } from './types'

export type Data = { [K in TableName]: Tables[K][] }
export type Row = Record<string, unknown>
/** A change that is on the screen but not yet confirmed by the database. */
export type Op = { n: number; table: TableName; id: string; kind: 'add' | 'edit' | 'remove'; row: Row }

/** The data as it will be when all changes are saved. Safe to use when some of them already are. */
export function applyOps(data: Data, ops: Op[]): Data {
  if (!ops.length) return data
  const next = { ...data } as Record<TableName, Row[]>
  for (const { table, id, kind, row } of ops) {
    const rows = next[table]
    if (kind === 'remove') next[table] = rows.filter((r) => r.id !== id)
    else if (kind === 'edit') next[table] = rows.map((r) => (r.id === id ? { ...r, ...row } : r))
    else if (!rows.some((r) => r.id === id)) next[table] = [...rows, { ...row, id }]
  }
  return next as Data
}
