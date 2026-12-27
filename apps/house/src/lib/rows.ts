import type { TableName, Tables } from './types'

export type Data = { [K in TableName]: Tables[K][] }
export type Row = Record<string, unknown>

export const editRows = (data: Data, table: TableName, ids: string[], patch: Row): Data => ({
  ...data,
  [table]: (data[table] as unknown as Row[]).map((r) => (ids.includes(r.id as string) ? { ...r, ...patch } : r)),
})
