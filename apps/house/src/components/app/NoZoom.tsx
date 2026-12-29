'use client'

import { useEffect } from 'react'
import { isInstalled } from '@/lib/install'

/**
 * The installed app keeps its size, like any other app; in the browser the page can still be zoomed.
 * Fingers are stopped by `touch-action` in globals.css. This is for the pinch of iPhone, and for the
 * touchpad, the wheel and the keys of a computer. Ctrl+0 stays, for a size that was changed earlier.
 */
export function NoZoom() {
  useEffect(() => {
    if (!isInstalled()) return
    const stop = (e: Event) => e.preventDefault()
    const onWheel = (e: WheelEvent) => e.ctrlKey && e.preventDefault() // a touchpad pinch comes as a wheel with Ctrl
    const onKey = (e: KeyboardEvent) => (e.ctrlKey || e.metaKey) && ['+', '-', '=', '_'].includes(e.key) && e.preventDefault()
    document.addEventListener('gesturestart', stop)
    document.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('gesturestart', stop)
      document.removeEventListener('wheel', onWheel)
      document.removeEventListener('keydown', onKey)
    }
  }, [])
  return null
}
