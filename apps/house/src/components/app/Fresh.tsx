'use client'

import { useEffect, useRef } from 'react'
import { VERSION, canReload } from '@/lib/version'

const EVERY = 60_000
const DONE = 'reloaded-for'

/** An app on the Home Screen stays open for days with the code it started with. This loads the new version when the person comes back to it; by then every change was already sent (store.tsx saves when the app is hidden). */
export function Fresh() {
  const asked = useRef(0)
  useEffect(() => {
    if (!VERSION) return
    const check = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - asked.current < EVERY) return
      asked.current = Date.now()
      const live = await fetch('/version', { cache: 'no-store' }).then((r) => r.json()).catch(() => null)
      if (!live?.version || live.version === VERSION) return
      const typing = !!document.activeElement?.matches('input, textarea, select')
      if (!canReload(window.location.pathname, { sheet: !!document.querySelector('dialog[open]'), typing })) {
        asked.current = 0
        return
      }
      // Once for a version, so an old copy that comes back from a cache can't make it go round and round.
      if (sessionStorage.getItem(DONE) === live.version) return
      sessionStorage.setItem(DONE, live.version)
      window.location.reload()
    }
    const onShow = () => void check()
    onShow()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])
  return null
}
