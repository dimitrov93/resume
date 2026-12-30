'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { setOpened } from './opening'
import { supabase } from './supabase'
import { addDays, todayIso } from './dates'
import { applyOps, type Data, type Op, type Row } from './rows'
import type { TableName } from './types'

type Toast = { id: number; text: string; undo?: () => void }

type Actions = {
  /** `row.id` is optional: pass one to use the new row before it is saved. */
  add: (table: TableName, row: Row) => Promise<string | null>
  addMany: (table: TableName, rows: Row[]) => Promise<boolean>
  edit: (table: TableName, id: string, patch: Row) => Promise<boolean>
  /** Shows the change now and saves it when the taps stop, so five taps make one request. */
  editSoon: (table: TableName, id: string, patch: Row) => void
  /** Sends what editSoon is still holding. */
  saveNow: () => void
  /** `after`: the id of a new row that the patch points to and that has to be saved first. */
  editMany: (table: TableName, ids: string[], patch: Row, after?: string) => Promise<boolean>
  remove: (table: TableName, id: string) => Promise<boolean>
  removeMany: (table: TableName, ids: string[]) => Promise<boolean>
  setDone: (id: string, done: boolean) => Promise<void>
  /** Saves a document file and returns its path, or null when it failed. */
  putDocument: (file: File, type: string) => Promise<string | null>
  documentUrl: (path: string) => Promise<string | null>
  dropDocument: (path: string) => Promise<boolean>
}
type Store = Actions & {
  data: Data
  me: string
  email: string
  say: (text: string, undo?: () => void) => void
  toast: Toast | null
  refresh: () => Promise<void>
}

const EMPTY: Data = { members: [], tasks: [], task_rows: [], shopping: [], shopping_lists: [], product_settings: [], shopping_trips: [], recipes: [], recipe_items: [], price_updates: [], cars: [], car_log: [], reminder_rules: [], pets: [], pet_care: [], pet_courses: [], pet_doses: [], pet_log: [], notes: [], bills: [], monthly_bills: [], documents: [] }
const NAMES = Object.keys(EMPTY) as TableName[]
/** New rows of these tables show before they are saved; the values are the database defaults that the screens read. */
const SHOW_NEW: Partial<Record<TableName, Row>> = {
  task_rows: { done: false, shopping_id: null, product: null, waiting: false },
  shopping: { qty: '', aisle: 'other', in_cart: false, bought_at: null, list_id: null, amount: 1, unit: 'pc', price: null, product_key: null, chains: [] },
  shopping_trips: { receipt: [] },
  recipes: { notes: '', meal: null },
  recipe_items: { qty: '', aisle: 'other', amount: 1, unit: 'pc', price: null, product_key: null, chains: [] },
  shopping_lists: {},
  product_settings: { price: null },
  bills: {},
  pet_doses: {},
  reminder_rules: { car_id: null },
  pet_log: { kg: null },
}
const FAILED = 'Не се записа. Провери връзката и опитай пак.'

const fileName = (type: string) => `${crypto.randomUUID()}.${type.split('/')[1].replace('jpeg', 'jpg')}`

function query(table: TableName) {
  const all = supabase.from(table).select('*')
  switch (table) {
    case 'tasks':
      return all.or(`done_at.is.null,done_at.gte.${addDays(todayIso(), -1)}`).order('due', { nullsFirst: false }).order('created_at')
    case 'task_rows':
      // Of the open tasks and those finished lately; it has the columns of task_rows.
      return supabase.from('recent_task_rows').select('*').order('position').order('created_at')
    case 'shopping':
      return all.is('bought_at', null).order('created_at')
    case 'shopping_trips':
      return all.order('finished_at', { ascending: false }).limit(300)
    case 'price_updates':
      return all.order('created_at', { ascending: false }).limit(14)
    case 'recipes':
      return all.order('name')
    case 'recipe_items':
    case 'shopping_lists':
    case 'product_settings':
      return all.order('created_at')
    case 'bills':
      return all.order('month', { ascending: false }).order('created_at')
    case 'cars':
    case 'pets':
      return all.order('position').order('created_at')
    case 'pet_care':
      return all.order('due', { nullsFirst: false }).order('created_at')
    case 'pet_courses':
    case 'reminder_rules':
      return all.order('created_at')
    case 'pet_doses':
      // Only today's are shown; one day more for a phone in another time zone.
      return all.gte('day', addDays(todayIso(), -1))
    case 'pet_log':
    case 'car_log':
      return all.order('happened_on', { ascending: false }).order('created_at', { ascending: false })
    case 'members':
    case 'monthly_bills':
      return all.order('name')
    default:
      return all.order('title')
  }
}

const Context = createContext<Store | null>(null)

export function useStore() {
  const store = useContext(Context)
  if (!store) throw new Error('useStore needs StoreProvider')
  return store
}

function useToast() {
  const [toast, setToast] = useState<Toast | null>(null)
  const say = useCallback((text: string, undo?: () => void) => {
    setToast({ id: Date.now(), text, undo: undo && (() => { setToast(null); undo() }) })
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])
  return { toast, say }
}

export function StoreProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const [saved, setSaved] = useState<Data | null>(null)
  const [ops, setOps] = useState<Op[]>([])
  const data = useMemo(() => saved && applyOps(saved, ops), [saved, ops])
  const [failed, setFailed] = useState(false)
  const joined = useRef(false)
  const asked = useRef(0)
  const shown = useRef(new Map<TableName, number>())
  const { toast, say } = useToast()

  const reload = useCallback(async (table: TableName) => {
    const n = ++asked.current
    const { data: rows, error } = await query(table)
    if (error) return false
    // An older answer can arrive after a newer one.
    if (n < (shown.current.get(table) ?? 0)) return true
    shown.current.set(table, n)
    setSaved((old) => ({ ...(old ?? EMPTY), [table]: rows }))
    return true
  }, [])

  const reloadAll = useCallback(async () => {
    if (!joined.current) {
      // Adds an invited person to the household on the first visit and refreshes their Google picture.
      const { data: member, error } = await supabase.rpc('sync_me')
      if (error) return setFailed(true)
      if (!member) {
        await supabase.auth.signOut({ scope: 'local' })
        return window.location.replace('/vlez#noaccess')
      }
      joined.current = true
    }
    const n = ++asked.current
    const results = await Promise.all(NAMES.map((name) => query(name)))
    if (results.some((r) => r.error)) return setFailed(true)
    setFailed(false)
    const fresh = NAMES.map((name, i) => [name, results[i].data] as const).filter(([name]) => n >= (shown.current.get(name) ?? 0))
    fresh.forEach(([name]) => shown.current.set(name, n))
    setSaved((old) => ({ ...(old ?? EMPTY), ...Object.fromEntries(fresh) }) as Data)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set only after the requests finish
    void reloadAll()
    const pending = new Map<string, ReturnType<typeof setTimeout>>()
    const channel = supabase
      .channel('house')
      .on('postgres_changes', { event: '*', schema: 'public' }, ({ table }) => {
        if (!NAMES.includes(table as TableName)) return
        clearTimeout(pending.get(table))
        pending.set(table, setTimeout(() => void reload(table as TableName), 150))
      })
      .subscribe()
    const onShow = () => document.visibilityState === 'visible' && void reloadAll()
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('online', onShow)
    return () => {
      pending.forEach(clearTimeout)
      void supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('online', onShow)
    }
  }, [reload, reloadAll])

  const household = data?.members[0]?.household_id
  const actions = useMemo<Actions>(() => {
    let count = 0
    /** The last request of each row: changes to one row go out one after another. */
    const queue = new Map<string, Promise<unknown>>()
    const waiting = new Map<string, { timer: ReturnType<typeof setTimeout>; send: () => void; op: Op }>()
    const flush = (id: string) => {
      const job = waiting.get(id)
      if (!job) return
      clearTimeout(job.timer)
      job.send()
    }
    const show = (list: Omit<Op, 'n'>[]) => {
      const made = list.map((op) => ({ ...op, n: ++count }))
      setOps((old) => [...old, ...made])
      return made
    }
    const send = (table: TableName, made: Op[], request: () => PromiseLike<{ error: unknown }>, after = '') => {
      const before = [...made.map((op) => op.id), after].map((id) => queue.get(id))
      const job = (async () => {
        await Promise.all(before)
        const { error } = await request()
        if (error) say(FAILED)
        const fresh = await reload(table)
        // Saved, but the new rows did not arrive: keep what is on the screen.
        if (!fresh && !error) setSaved((old) => old && applyOps(old, made))
        setOps((old) => old.filter((op) => !made.includes(op)))
        return !error
      })()
      made.forEach((op) => queue.set(op.id, job))
      return job
    }
    const addMany: Actions['addMany'] = (table, rows) => {
      const full = rows.map((row): Row & { id: string } => ({ id: crypto.randomUUID(), ...row }))
      const defaults = SHOW_NEW[table]
      const made = defaults ? show(full.map((row) => ({ table, id: row.id, kind: 'add', row: { ...defaults, ...row } }))) : []
      return send(table, made, () => supabase.from(table).insert(full))
    }
    const editMany: Actions['editMany'] = (table, ids, patch, after) => {
      ids.forEach(flush)
      return send(table, show(ids.map((id) => ({ table, id, kind: 'edit', row: patch }))), () => supabase.from(table).update(patch).in('id', ids), after)
    }
    const editSoon: Actions['editSoon'] = (table, id, patch) => {
      const old = waiting.get(id)
      if (old) clearTimeout(old.timer)
      const op: Op = { n: ++count, table, id, kind: 'edit', row: { ...old?.op.row, ...patch } }
      setOps((ops) => [...ops.filter((o) => o !== old?.op), op])
      const go = () => {
        waiting.delete(id)
        void send(table, [op], () => supabase.from(table).update(op.row).eq('id', id))
      }
      waiting.set(id, { timer: setTimeout(go, 500), send: go, op })
    }
    const removeMany: Actions['removeMany'] = (table, ids) => {
      ids.forEach(flush)
      return send(table, show(ids.map((id) => ({ table, id, kind: 'remove', row: {} }))), () => supabase.from(table).delete().in('id', ids))
    }
    const bucket = supabase.storage.from('documents')
    return {
      add: async (table, row) => {
        const id = (row.id as string | undefined) ?? crypto.randomUUID()
        return (await addMany(table, [{ ...row, id }])) ? id : null
      },
      addMany,
      edit: (table, id, patch) => editMany(table, [id], patch),
      editMany,
      editSoon,
      saveNow: () => [...waiting.keys()].forEach(flush),
      remove: (table, id) => removeMany(table, [id]),
      removeMany,
      setDone: async (id, done) => {
        await send('tasks', show([{ table: 'tasks', id, kind: 'edit', row: { done_at: done ? new Date().toISOString() : null } }]), () => supabase.rpc('set_task_done', { task_id: id, is_done: done }))
      },
      putDocument: async (file, type) => {
        const path = `${household}/${fileName(type)}`
        const { error } = await bucket.upload(path, file, { contentType: type })
        return error ? null : path
      },
      documentUrl: async (path) => (await bucket.createSignedUrl(path, 300)).data?.signedUrl ?? null,
      dropDocument: async (path) => !(await bucket.remove([path])).error,
    }
  }, [household, reload, say])

  const { saveNow } = actions
  useEffect(() => {
    // A phone can close the app right after the last tap, so save before it goes to the background.
    const onHide = () => document.visibilityState === 'hidden' && saveNow()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      saveNow()
    }
  }, [saveNow])

  const shows = !!data || failed
  useEffect(() => {
    if (shows) setOpened()
  }, [shows])

  if (!data) {
    return (
      <main className="page" aria-busy={!failed}>
        <h1>Вкъщи</h1>
        {failed ? (
          <div className="mt-4 grid gap-4">
            <p>Данните не се заредиха. Провери интернета и опитай пак.</p>
            <button className="main-btn" onClick={() => void reloadAll()}>Опитай пак</button>
          </div>
        ) : (
          <div className="mt-4 h-[280px] rounded-[24px] bg-white/70" />
        )}
      </main>
    )
  }
  return <Context.Provider value={{ ...actions, data, me: session.user.id, email: session.user.email ?? '', say, toast, refresh: reloadAll }}>{children}</Context.Provider>
}
