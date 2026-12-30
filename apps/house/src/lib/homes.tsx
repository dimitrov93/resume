'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { setOpenHome } from './home'
import { pickHome, type Home, type HomeLook, type Mine, type Opened } from './homeRules'
import { setOpened } from './opening'
import { supabase } from './supabase'
import { useToast, type Toast } from './useToast'

/** While the person waits on the cards, an invitation has to appear by itself. */
const LOOK_AGAIN = 15_000
const OFFLINE = 'Не стана. Провери връзката и опитай пак.'
const PROBLEMS: Record<string, string> = {
  forbidden: 'Това го може само стопанин на домакинството.',
  over: 'Поканата вече не важи.',
  member: 'Този човек вече е в домакинството.',
  mail: 'Провери имейла.',
  many: 'Станаха твърде много. Първо премахни някого или спри стара покана.',
}

type Store = {
  me: string
  /** Null until it is loaded. */
  mine: Mine | null
  failed: boolean
  /** The household that is open; null shows the cards. */
  home: Home | null
  /** Grows with every answer, for what else has to be read again. */
  version: number
  /** The name of a household that this phone had open and that I am not in any more. */
  lost: string | null
  clearLost: () => void
  /** What the link of an invitation led to, when it needs a word. */
  link: Opened | null
  clearLink: () => void
  reload: () => Promise<void>
  open: (id: string) => void
  /** Back to the cards. The app still starts in the last household. */
  showAll: () => void
  /** Calls a function of the database about households. The answer, or null when it failed and the person was told. */
  ask: <T = unknown>(name: string, args: Record<string, unknown>) => Promise<{ answer: T } | null>
  create: (look: HomeLook) => Promise<boolean>
  say: (text: string, undo?: () => void) => void
  toast: Toast | null
}

const Context = createContext<Store | null>(null)
export function useHomes() {
  const homes = useContext(Context)
  if (!homes) throw new Error('useHomes needs HomesProvider')
  return homes
}

const LAST = (me: string) => `house-last:${me}`
const LINK = 'house-invite'
/** Kept until the person has signed in. */
export const keepInvite = (code: string) => localStorage.setItem(LINK, code)

function lastHome(me: string): { id: string; name: string } | null {
  try {
    return JSON.parse(localStorage.getItem(LAST(me)) ?? 'null')
  } catch {
    return null
  }
}
const setLast = (me: string, home: { id: string; name: string } | null) => {
  try {
    if (home) localStorage.setItem(LAST(me), JSON.stringify({ id: home.id, name: home.name }))
    else localStorage.removeItem(LAST(me))
  } catch {} // Without storage the app starts with the cards.
}

/** The household in the link of a notification; it leaves the address, so a reload does not go back to it. */
function takeFromAddress() {
  const url = new URL(window.location.href)
  const id = url.searchParams.get('dom')
  if (id) {
    url.searchParams.delete('dom')
    window.history.replaceState(window.history.state, '', url)
  }
  return id
}

export async function signOut(me: string) {
  setLast(me, null)
  setOpenHome('')
  await supabase.auth.signOut({ scope: 'local' })
}

/** Me, the households I am in and which one is open. The data of the open one is in store.tsx. */
export function HomesProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const me = session.user.id
  const [mine, setMine] = useState<Mine | null>(null)
  const [failed, setFailed] = useState(false)
  const [id, setId] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [lost, setLost] = useState<string | null>(null)
  const [link, setLink] = useState<Opened | null>(null)
  const { toast, say } = useToast()
  /** What is open now, for answers that arrive later. */
  const now = useRef<{ id: string | null; started: boolean; asked: number }>({ id: null, started: false, asked: 0 })

  const show = useCallback((next: string | null) => {
    now.current.id = next
    setOpenHome(next ?? '')
    setId(next)
  }, [])

  const reload = useCallback(async () => {
    const n = ++now.current.asked
    const { data, error } = await supabase.rpc('my_homes')
    if (n !== now.current.asked) return
    if (error) return setFailed(true)
    if (!data) {
      // Not a Google account, or one that is gone.
      await signOut(me)
      return window.location.replace('/vlez#error')
    }
    let fresh = data as Mine
    if (!now.current.started) {
      now.current.started = true
      const code = localStorage.getItem(LINK)
      const chosen = pickHome(fresh.homes, takeFromAddress(), lastHome(me))
      let start = chosen.id
      if (code) {
        const { data: led, error: unread } = await supabase.rpc('open_invite', { invite_code: code })
        if (!unread) {
          localStorage.removeItem(LINK)
          const to = led as Opened
          start = to.is === 'in' ? (to.home ?? null) : null
          if (to.is !== 'in' && to.is !== 'mine') setLink(to)
          fresh = ((await supabase.rpc('my_homes')).data as Mine | null) ?? fresh
        }
      }
      if (chosen.lost) {
        setLast(me, null)
        setLost(chosen.lost)
      }
      show(start)
    } else if (now.current.id && !fresh.homes.some((h) => h.id === now.current.id && !h.deleted_at)) {
      // Somebody took me out, or deleted it.
      setLost(lastHome(me)?.name ?? null)
      setLast(me, null)
      show(null)
    }
    setFailed(false)
    setMine(fresh)
    setVersion((v) => v + 1)
    const opened = fresh.homes.find((h) => h.id === now.current.id)
    if (opened) setLast(me, opened)
  }, [me, show])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set only after the request finishes
    void reload()
    let timer: ReturnType<typeof setTimeout>
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void reload(), 200)
    }
    const channel = supabase.channel('homes')
    for (const table of ['members', 'households', 'member_invites']) channel.on('postgres_changes', { event: '*', schema: 'public', table }, soon)
    channel.subscribe()
    const onShow = () => document.visibilityState === 'visible' && soon()
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('online', onShow)
    return () => {
      clearTimeout(timer)
      void supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('online', onShow)
    }
  }, [reload])
  useEffect(() => {
    if (id || !mine) return
    const timer = setInterval(() => document.visibilityState === 'visible' && void reload(), LOOK_AGAIN)
    return () => clearInterval(timer)
  }, [id, mine, reload])

  const shows = failed || (!!mine && !id)
  useEffect(() => {
    if (shows) setOpened()
  }, [shows])

  const open = useCallback((next: string) => {
    setLost(null)
    setLink(null)
    const found = mine?.homes.find((h) => h.id === next)
    if (found) setLast(me, found)
    show(next)
  }, [me, mine, show])

  const ask = useCallback(async <T,>(name: string, args: Record<string, unknown>) => {
    const { data, error } = await supabase.rpc(name, args)
    const problem = error ? OFFLINE : typeof data === 'string' ? PROBLEMS[data] : PROBLEMS[(data as { problem?: string } | null)?.problem ?? '']
    if (problem) {
      say(problem)
      return null
    }
    return { answer: data as T }
  }, [say])

  const create = useCallback(async ({ name, kind, hue }: HomeLook) => {
    const { data, error } = await supabase.rpc('create_home', { home_name: name, home_kind: kind, home_hue: hue })
    if (error) {
      say(error.message === 'many' ? 'Можеш да си стопанин на най-много 5 домакинства.' : OFFLINE)
      return false
    }
    await reload()
    open(data as string)
    return true
  }, [open, reload, say])

  const home = mine?.homes.find((h) => h.id === id) ?? null
  const value = useMemo<Store>(
    () => ({ me, mine, failed, home, version, lost, clearLost: () => setLost(null), link, clearLink: () => setLink(null), reload, open, showAll: () => { show(null); void reload() }, ask, create, say, toast }),
    [me, mine, failed, home, version, lost, link, reload, open, show, ask, create, say, toast],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}
