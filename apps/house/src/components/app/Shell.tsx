'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { HomesProvider, useHomes } from '@/lib/homes'
import { setOpened } from '@/lib/opening'
import { StoreProvider } from '@/lib/store'
import { hasSavedSession, supabase } from '@/lib/supabase'
import { startTrail, useFollowTrail } from '@/lib/useTrail'
import { Avatar } from '@/components/Avatar'
import { Icon, type IconName } from '@/components/Icon'
import { Keyboard } from '@/components/app/Keyboard'
import { GoIn, type Way } from '@/components/homes/GoIn'
import { isStill } from '@/components/homes/House3D'
import { HomesScreen } from '@/components/homes/HomesScreen'

const TABS: { href: string; label: string; /** Without one it is my picture. */ icon?: IconName }[] = [
  { href: '/', label: 'Начало', icon: 'home' },
  { href: '/zadachi', label: 'Задачи', icon: 'tasks' },
  { href: '/pazar', label: 'Пазар', icon: 'basket' },
  { href: '/dom', label: 'Дом', icon: 'shelf' },
  { href: '/profil', label: 'Профил' },
]

function MyPicture() {
  const { mine, me } = useHomes()
  return mine && <span aria-hidden><Avatar member={{ user_id: me, name: mine.name, avatar_url: mine.avatar_url }} size={26} /></span>
}

function Toast() {
  const { toast } = useHomes()
  const ref = useRef<HTMLDivElement>(null)
  // An open sheet covers everything that is not a popover opened after it. Older iPhones have no popovers.
  useLayoutEffect(() => {
    const el = ref.current
    if (!toast || !el?.showPopover) return
    // The keyboard of an iPhone moves the page up while it is open, and back when it closes.
    const view = window.visualViewport
    const place = () => el.style.setProperty('--view-top', `${view?.offsetTop ?? 0}px`)
    place()
    view?.addEventListener('resize', place)
    view?.addEventListener('scroll', place)
    el.showPopover()
    return () => {
      view?.removeEventListener('resize', place)
      view?.removeEventListener('scroll', place)
      el.hidePopover()
    }
  }, [toast])
  return (
    <div role="status">
      <div ref={ref} popover="manual" className="toast pointer-events-none fixed inset-x-0 z-30 mx-auto max-w-[520px] pr-[92px] pl-[18px]">
        {toast && (
          <div key={toast.id} className="pop pointer-events-auto flex min-h-14 items-center justify-between gap-2 rounded-[20px] bg-ink py-1.5 pr-1.5 pl-[18px] text-[16px] leading-5 text-white">
            <span>{toast.text}</span>
            {toast.undo && <button onClick={toast.undo} className="h-11 shrink-0 px-3 font-extrabold text-honey-bright">Върни</button>}
          </div>
        )}
      </div>
    </div>
  )
}

function Steps() {
  useFollowTrail()
  return null
}

/** The open household with the main menu, or the cards to choose one. */
function Inside({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const { mine, home, failed, reload, open } = useHomes()
  const [way, setWay] = useState<Way | null>(null)
  /** Whether the film into the household still plays. */
  const [plays, setPlays] = useState(false)
  /** The household whose data has come. */
  const [shown, setShown] = useState('')
  const id = home?.id ?? ''
  const onShows = useCallback(() => setShown(id), [id])
  const enter = (next: Way) => {
    if (isStill()) return open(next.id)
    if (way) return
    setShown('')
    setPlays(true)
    setWay(next)
  }
  if (!mine)
    return (
      <main className="page" aria-busy={!failed}>
        <h1>Вкъщи</h1>
        {failed && (
          <div className="mt-4 grid gap-4">
            <p>Данните не се заредиха. Провери интернета и опитай пак.</p>
            <button className="main-btn" onClick={() => void reload()}>Опитай пак</button>
          </div>
        )}
      </main>
    )
  const film = way && <GoIn key={`film-${way.id}`} way={way} ready={shown === way.id} onStart={() => open(way.id)} onEnd={() => setPlays(false)} onGone={() => setWay(null)} />
  if (!home)
    return (
      <>
        <HomesScreen coming={way?.id} onEnter={enter} />
        {film}
      </>
    )
  return (
    <>
      <StoreProvider key={home.id} household={home.id} onShows={onShows} hidden={plays}>
        <Suspense><Steps /></Suspense>
        {children}
        <Keyboard />
        <nav aria-label="Основно меню" className="main-nav at-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="mx-auto grid h-[76px] max-w-[520px] grid-cols-5 px-2 pt-2">
            {TABS.map((t) => {
              const on = t.href === '/' ? path === '/' : path.startsWith(t.href)
              return (
                <Link key={t.href} href={t.href} onClick={() => startTrail(t.href)} aria-current={on ? 'page' : undefined} className={`press flex h-14 flex-col items-center gap-0.5 text-[14px] leading-[18px] font-extrabold ${on ? 'text-pine' : 'text-soft'}`}>
                  <span className={`grid h-8 w-[54px] place-items-center rounded-2xl transition-colors ${on ? 'bg-mist' : ''}`}>{t.icon ? <Icon name={t.icon} /> : <MyPicture />}</span>
                  {t.label}
                </Link>
              )
            })}
          </div>
        </nav>
      </StoreProvider>
      {film}
    </>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [session, setSession] = useState<Session | null>(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      // With a weak signal the saved sign-in can't be renewed yet. That is not a reason to ask for Google again.
      const waiting = !next && hasSavedSession()
      setOffline(waiting)
      if (waiting) return
      if (!next) router.replace('/vlez')
      // Keep the same object while the user is the same, so a token refresh does not remount the app.
      setSession((old) => (old && next && old.user.id === next.user.id ? old : next))
    })
    return () => data.subscription.unsubscribe()
  }, [router])
  useEffect(() => {
    if (!offline) return
    setOpened()
    const again = () => window.location.reload()
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [offline])
  useEffect(() => {
    // Asks the browser not to clear the saved sign-in when space runs low.
    if (session) void navigator.storage?.persist?.().catch(() => false)
  }, [session])

  if (!session && offline)
    return (
      <main className="page">
        <h1>Вкъщи</h1>
        <p className="mt-4 mb-4">Няма връзка. Входът ти е запазен, пробвай пак след малко.</p>
        <button className="main-btn" onClick={() => window.location.reload()}>Опитай пак</button>
      </main>
    )
  if (!session) return null
  return (
    <HomesProvider key={session.user.id} session={session}>
      <Inside>{children}</Inside>
      <Toast />
    </HomesProvider>
  )
}
