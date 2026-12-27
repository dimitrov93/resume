'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { addDays, todayIso } from './dates'
import { addRow, arrange, dropFile, editRows, getFile, putFile, readLocal, removeRow, setTaskDone, writeLocal, type Data, type Row } from './local'
import type { TableName } from './types'

type Toast = { id: number; text: string; undo?: () => void }

type Actions = {
  add: (table: TableName, row: Row) => Promise<string | null>
  edit: (table: TableName, id: string, patch: Row) => Promise<boolean>
  editMany: (table: TableName, ids: string[], patch: Row) => Promise<boolean>
  remove: (table: TableName, id: string) => Promise<boolean>
  setDone: (id: string, done: boolean) => Promise<void>
  /** Saves a document file and returns its path, or null when it failed. */
  putDocument: (file: File, type: string) => Promise<string | null>
  documentUrl: (path: string) => Promise<string | null>
  dropDocument: (path: string) => Promise<boolean>
}
type Store = Actions & {
  data: Data
  me: string
  /** No account: everything stays in this browser. */
  local: boolean
  say: (text: string, undo?: () => void) => void
  toast: Toast | null
  refresh: () => Promise<void>
}

const EMPTY: Data = { members: [], tasks: [], shopping: [], cars: [], car_log: [], notes: [], documents: [] }
const NAMES = Object.keys(EMPTY) as TableName[]
const FAILED = 'Не се записа. Провери връзката и опитай пак.'
const FULL = 'Не се записа. Паметта на браузъра е пълна или е забранена.'

const fileName = (type: string) => `${crypto.randomUUID()}.${type.split('/')[1].replace('jpeg', 'jpg')}`

function query(table: TableName) {
  const all = supabase.from(table).select('*')
  switch (table) {
    case 'tasks':
      return all.or(`done_at.is.null,done_at.gte.${addDays(todayIso(), -1)}`).order('due', { nullsFirst: false }).order('created_at')
    case 'shopping':
      return all.or(`bought_at.is.null,bought_at.gte.${addDays(todayIso(), -120)}`).order('created_at')
    case 'cars':
      return all.order('position')
    case 'car_log':
      return all.order('happened_on', { ascending: false }).order('created_at', { ascending: false })
    case 'members':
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

export function LocalStoreProvider({ children }: { children: React.ReactNode }) {
  // Rendered only after the session check in the browser, so localStorage is available.
  const [data, setData] = useState<Data>(readLocal)
  const { toast, say } = useToast()

  useEffect(() => {
    const onStorage = () => setData(readLocal())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const actions = useMemo<Actions>(() => {
    // Always starts from what is saved, so an undo that fires later does not bring back old data.
    const commit = (change: (old: Data) => Data) => {
      const next = change(readLocal())
      if (!writeLocal(next)) {
        say(FULL)
        return false
      }
      setData(next)
      return true
    }
    const editMany: Actions['editMany'] = async (table, ids, patch) => commit((old) => editRows(old, table, ids, patch))
    return {
      add: async (table, row) => {
        let id = ''
        const ok = commit((old) => {
          const made = addRow(old, table, row)
          id = made.id
          return made.data
        })
        return ok ? id : null
      },
      edit: (table, id, patch) => editMany(table, [id], patch),
      editMany,
      remove: async (table, id) => commit((old) => removeRow(old, table, id)),
      setDone: async (id, done) => void commit((old) => setTaskDone(old, id, done)),
      putDocument: async (file, type) => {
        const path = fileName(type)
        return putFile(path, file).then(() => path, () => null)
      },
      documentUrl: async (path) => {
        const file = await getFile(path).catch(() => undefined)
        return file ? URL.createObjectURL(file) : null
      },
      dropDocument: (path) => dropFile(path).then(() => true, () => false),
    }
  }, [say])

  const shown = useMemo(() => arrange(data), [data])
  return <Context.Provider value={{ ...actions, data: shown, me: 'me', local: true, say, toast, refresh: async () => setData(readLocal()) }}>{children}</Context.Provider>
}

export function StoreProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const joined = useRef(false)
  const { toast, say } = useToast()

  const reload = useCallback(async (table: TableName) => {
    const { data: rows, error } = await query(table)
    if (error) return false
    setData((old) => ({ ...(old ?? EMPTY), [table]: rows }))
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
    const results = await Promise.all(NAMES.map((name) => query(name)))
    if (results.some((r) => r.error)) return setFailed(true)
    setFailed(false)
    setData(Object.fromEntries(NAMES.map((name, i) => [name, results[i].data])) as unknown as Data)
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
    const patchLocal = (table: TableName, ids: string[], patch: Row) => setData((old) => old && editRows(old, table, ids, patch))
    const finish = async (table: TableName, error: unknown) => {
      if (error) say(FAILED)
      await reload(table)
      return !error
    }
    const editMany: Actions['editMany'] = async (table, ids, patch) => {
      patchLocal(table, ids, patch)
      const { error } = await supabase.from(table).update(patch).in('id', ids)
      return finish(table, error)
    }
    const bucket = supabase.storage.from('documents')
    return {
      add: async (table, row) => {
        const { data: made, error } = await supabase.from(table).insert(row).select('id').single()
        return (await finish(table, error)) ? (made as { id: string }).id : null
      },
      edit: (table, id, patch) => editMany(table, [id], patch),
      editMany,
      remove: async (table, id) => {
        const { error } = await supabase.from(table).delete().eq('id', id)
        return finish(table, error)
      },
      setDone: async (id, done) => {
        patchLocal('tasks', [id], { done_at: done ? new Date().toISOString() : null })
        const { error } = await supabase.rpc('set_task_done', { task_id: id, is_done: done })
        await finish('tasks', error)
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
  return <Context.Provider value={{ ...actions, data, me: session.user.id, local: false, say, toast, refresh: reloadAll }}>{children}</Context.Provider>
}
