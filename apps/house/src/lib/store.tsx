'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { addDays, todayIso } from './dates'
import type { TableName, Tables } from './types'

type Data = { [K in TableName]: Tables[K][] }
type Toast = { id: number; text: string; undo?: () => void }
type Row = Record<string, unknown>

type Store = {
  data: Data
  me: string
  say: (text: string, undo?: () => void) => void
  toast: Toast | null
  add: (table: TableName, row: Row) => Promise<string | null>
  edit: (table: TableName, id: string, patch: Row) => Promise<boolean>
  remove: (table: TableName, id: string) => Promise<boolean>
  setDone: (id: string, done: boolean) => Promise<void>
  reload: (table: TableName) => Promise<boolean>
}

const EMPTY: Data = { members: [], tasks: [], shopping: [], cars: [], car_log: [], notes: [], documents: [] }
const NAMES = Object.keys(EMPTY) as TableName[]
const FAILED = 'Не се записа. Провери връзката и опитай пак.'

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

export function StoreProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  const say = useCallback((text: string, undo?: () => void) => {
    setToast({ id: Date.now(), text, undo: undo && (() => { setToast(null); undo() }) })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  const reload = useCallback(async (table: TableName) => {
    const { data: rows, error } = await query(table)
    if (error) return false
    setData((old) => ({ ...(old ?? EMPTY), [table]: rows }))
    return true
  }, [])

  const reloadAll = useCallback(async () => {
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

  const store = useMemo<Store | null>(() => {
    if (!data) return null
    const patchLocal = (table: TableName, id: string, patch: Row) =>
      setData((old) => old && { ...old, [table]: (old[table] as unknown as Row[]).map((r) => (r.id === id ? { ...r, ...patch } : r)) })
    const finish = async (table: TableName, error: unknown) => {
      if (error) say(FAILED)
      await reload(table)
      return !error
    }
    return {
      data,
      me: session.user.id,
      say,
      toast,
      reload,
      add: async (table, row) => {
        const { data: made, error } = await supabase.from(table).insert(row).select('id').single()
        return (await finish(table, error)) ? (made as { id: string }).id : null
      },
      edit: async (table, id, patch) => {
        patchLocal(table, id, patch)
        const { error } = await supabase.from(table).update(patch).eq('id', id)
        return finish(table, error)
      },
      remove: async (table, id) => {
        const { error } = await supabase.from(table).delete().eq('id', id)
        return finish(table, error)
      },
      setDone: async (id, done) => {
        patchLocal('tasks', id, { done_at: done ? new Date().toISOString() : null })
        const { error } = await supabase.rpc('set_task_done', { task_id: id, is_done: done })
        await finish('tasks', error)
      },
    }
  }, [data, reload, say, session.user.id, toast])

  if (!store) {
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
  return <Context.Provider value={store}>{children}</Context.Provider>
}
