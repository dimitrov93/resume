import { LOCAL_KEY, getFile, readLocal, starter } from './local'
import { supabase } from './supabase'
import type { Member } from './types'

const strip = <T extends object>(row: T, ...keys: string[]) => Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k)))

/** What was written on this device without an account, minus the untouched sample cars and finished tasks. */
function pending() {
  const data = readLocal()
  const blank = starter().cars.map((c) => JSON.stringify(strip(c, 'id')))
  const logged = new Set(data.car_log.map((l) => l.car_id))
  return {
    tasks: data.tasks.filter((t) => !t.done_at),
    shopping: data.shopping,
    cars: data.cars.filter((c) => logged.has(c.id) || !blank.includes(JSON.stringify(strip(c, 'id')))),
    car_log: data.car_log,
    notes: data.notes,
    documents: data.documents,
  }
}

export function countPending() {
  try {
    if (!localStorage.getItem(LOCAL_KEY)) return 0
  } catch {
    return 0
  }
  return Object.values(pending()).reduce((sum, rows) => sum + rows.length, 0)
}

/** Ids stay the same and existing rows are skipped, so a retry after a dropped connection adds nothing twice. */
export async function transfer(me: string, members: Member[]) {
  const data = pending()
  const household = members[0].household_id
  const partner = members.find((m) => m.user_id !== me)?.user_id ?? null
  const who = (id: string | null) => (id === 'me' ? me : id === 'partner' ? partner : null)

  const documents = []
  for (const doc of data.documents) {
    const file = await getFile(doc.path)
    if (!file) continue
    const path = `${household}/${doc.path}`
    const { error } = await supabase.storage.from('documents').upload(path, file, { contentType: doc.mime, upsert: true })
    if (error) return false
    documents.push({ ...strip(doc, 'household_id'), path })
  }
  const batches: [string, object[]][] = [
    ['cars', data.cars],
    ['car_log', data.car_log],
    ['tasks', data.tasks.map((t) => ({ ...strip(t, 'spawned_from'), assignee: who(t.assignee) }))],
    ['shopping', data.shopping],
    ['notes', data.notes],
    ['documents', documents],
  ]
  for (const [table, rows] of batches) {
    if (!rows.length) continue
    const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id', ignoreDuplicates: true })
    if (error) return false
  }
  putAside()
  return true
}

/** Keeps a copy under another name instead of deleting, in case something is missed. */
export function putAside() {
  const saved = localStorage.getItem(LOCAL_KEY)
  if (saved) localStorage.setItem(`${LOCAL_KEY}-old`, saved)
  localStorage.removeItem(LOCAL_KEY)
}
