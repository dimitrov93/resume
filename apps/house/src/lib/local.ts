import { addDays, addMonths, todayIso } from './dates.ts'
import type { Repeat, TableName, Tables } from './types'

export type Data = { [K in TableName]: Tables[K][] }
export type Row = Record<string, unknown>

/** Data for the no-login mode. It lives only in this browser. */
export const LOCAL_KEY = 'house-local-v1'
const MODE_KEY = 'house-without-account'

export function isLocalMode() {
  try {
    return localStorage.getItem(MODE_KEY) === 'yes'
  } catch {
    return false
  }
}
export function setLocalMode(on: boolean) {
  try {
    if (on) localStorage.setItem(MODE_KEY, 'yes')
    else localStorage.removeItem(MODE_KEY)
  } catch {
    // Storage is blocked: the choice is asked again next time.
  }
}

export const starter = (): Data => ({
  members: [
    { user_id: 'me', household_id: 'local', name: 'Аз', avatar_url: '' },
    { user_id: 'partner', household_id: 'local', name: 'Тя', avatar_url: '' },
  ],
  tasks: [],
  shopping: [],
  cars: [makeCar({ name: 'Кола 1' }), makeCar({ name: 'Кола 2', paint: 'red' })],
  car_log: [],
  notes: [],
  documents: [],
})

function makeCar(row: Row): Tables['cars'] {
  return {
    ...{ info: '', paint: 'light', km: null, oil_due_km: null, oil_interval_km: 15000 },
    ...{ vignette_due: null, insurance_due: null, inspection_due: null, tires: '', oil_spec: '', spare_tires: '' },
    ...row,
    id: crypto.randomUUID(),
  } as Tables['cars']
}

export function readLocal(): Data {
  try {
    const saved = localStorage.getItem(LOCAL_KEY)
    if (saved) return { ...starter(), ...(JSON.parse(saved) as Data) }
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  const fresh = starter()
  writeLocal(fresh)
  return fresh
}

export function writeLocal(data: Data) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

const rows = (data: Data, table: TableName) => data[table] as unknown as Row[]

export function addRow(data: Data, table: TableName, row: Row): { data: Data; id: string } {
  const defaults: Partial<Record<TableName, Row>> = {
    tasks: { note: '', due: null, assignee: null, repeat: null, last_done: null, done_at: null },
    shopping: { qty: '', in_cart: false, bought_at: null },
    documents: { household_id: 'local' },
  }
  const full = table === 'cars' ? (makeCar(row) as unknown as Row) : { ...defaults[table], ...row, id: crypto.randomUUID() }
  return { data: { ...data, [table]: [...rows(data, table), full] }, id: full.id as string }
}

export const editRows = (data: Data, table: TableName, ids: string[], patch: Row): Data => ({
  ...data,
  [table]: rows(data, table).map((r) => (ids.includes(r.id as string) ? { ...r, ...patch } : r)),
})

export function removeRow(data: Data, table: TableName, id: string): Data {
  const next = { ...data, [table]: rows(data, table).filter((r) => r.id !== id) }
  return table === 'cars' ? { ...next, car_log: next.car_log.filter((l) => l.car_id !== id) } : next
}

function nextDue(repeat: Repeat, today: string) {
  if (repeat === 'week') return addDays(today, 7)
  return addMonths(today, { month: 1, quarter: 3, half: 6, year: 12 }[repeat])
}

/** Same behavior as set_task_done in the database. */
export function setTaskDone(data: Data, id: string, done: boolean, today = todayIso()): Data {
  const task = data.tasks.find((t) => t.id === id)
  if (!task || !!task.done_at === done) return data
  const next = editRows(data, 'tasks', [id], { done_at: done ? new Date().toISOString() : null })
  if (!done) return { ...next, tasks: next.tasks.filter((t) => t.done_at || t.spawned_from !== id) }
  if (!task.repeat) return next
  const { title, note, list, assignee, repeat } = task
  return addRow(next, 'tasks', { title, note, list, assignee, repeat, due: nextDue(repeat, today), last_done: today, spawned_from: id }).data
}

/** The order each screen expects; the database does the same with ORDER BY. */
export function arrange(data: Data): Data {
  const by = <T>(list: T[], key: (item: T) => string) => [...list].sort((a, b) => key(a).localeCompare(key(b)))
  const since = addDays(todayIso(), -1)
  return {
    ...data,
    tasks: by(data.tasks.filter((t) => !t.done_at || t.done_at >= since), (t) => t.due ?? '9'),
    car_log: by(data.car_log, (l) => l.happened_on).reverse(),
    notes: by(data.notes, (n) => n.title),
    documents: by(data.documents, (d) => d.title),
  }
}

// Document files are too big for localStorage, so they go to IndexedDB.
function files<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('house-files', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('files')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('files', mode)
      const request = run(tx.objectStore('files'))
      tx.oncomplete = () => {
        open.result.close()
        resolve(request.result)
      }
      tx.onerror = tx.onabort = () => reject(tx.error)
    }
  })
}
export const putFile = (path: string, file: Blob) => files('readwrite', (s) => s.put(file, path))
export const getFile = (path: string) => files<Blob | undefined>('readonly', (s) => s.get(path))
export const dropFile = (path: string) => files('readwrite', (s) => s.delete(path))
