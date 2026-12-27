'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { LocalStoreProvider, StoreProvider, useStore } from '@/lib/store'
import { isLocalMode, setLocalMode } from '@/lib/local'
import { supabase } from '@/lib/supabase'
import { Icon, type IconName } from './Icon'

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Начало', icon: 'home' },
  { href: '/zadachi', label: 'Задачи', icon: 'tasks' },
  { href: '/pazar', label: 'Пазар', icon: 'basket' },
  { href: '/koli', label: 'Коли', icon: 'car' },
  { href: '/dom', label: 'Дом', icon: 'shelf' },
]

function Toast() {
  const { toast } = useStore()
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 z-30 mx-auto max-w-[520px] pr-[92px] pl-[18px]" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 96px)' }}>
      {toast && (
        <div key={toast.id} className="pop pointer-events-auto flex min-h-14 items-center justify-between gap-2 rounded-[20px] bg-ink py-1.5 pr-1.5 pl-[18px] text-[16px] leading-5 text-white">
          <span>{toast.text}</span>
          {toast.undo && <button onClick={toast.undo} className="h-11 shrink-0 px-3 font-extrabold text-[#ffc95c]">Върни</button>}
        </div>
      )}
    </div>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (next) setLocalMode(false)
      else if (!isLocalMode()) return router.replace('/vlez')
      // Keep the same object while the user is the same, so a token refresh does not remount the app.
      setSession((old) => (old && next && old.user.id === next.user.id ? old : next))
    })
    return () => data.subscription.unsubscribe()
  }, [router])

  const app = (
    <>
      {children}
      <Toast />
      <nav aria-label="Основно меню" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto grid h-[76px] max-w-[520px] grid-cols-5 px-2 pt-2">
          {TABS.map((t) => {
            const on = path === t.href
            return (
              <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={`press flex h-14 flex-col items-center gap-0.5 text-[14px] leading-[18px] font-extrabold ${on ? 'text-pine' : 'text-soft'}`}>
                <span className={`grid h-8 w-[54px] place-items-center rounded-2xl transition-colors ${on ? 'bg-mist' : ''}`}><Icon name={t.icon} /></span>
                {t.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )

  // "Продължи без профил" keeps the data in this browser.
  if (session === undefined) return null
  if (session === null) return <LocalStoreProvider>{app}</LocalStoreProvider>
  return (
    <StoreProvider key={session.user.id} session={session}>
      {app}
    </StoreProvider>
  )
}
