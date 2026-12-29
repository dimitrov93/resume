'use client'

import { useSyncExternalStore } from 'react'

/** Android and desktop Chrome give an event with a ready dialog; on iPhone people add the app from the share menu. */
type InstallEvent = Event & { prompt: () => Promise<unknown> }
export type InstallWay = 'none' | 'dialog' | 'steps'

let event: InstallEvent | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())

// The event can come before any component is on the page, so listen as soon as the file loads.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    event = e as InstallEvent
    tell()
  })
  window.addEventListener('appinstalled', () => {
    event = null
    tell()
  })
}

/** Opened from its icon, not in the browser. */
export const isInstalled = () => !!(navigator as Navigator & { standalone?: boolean }).standalone || matchMedia('(display-mode: standalone)').matches

function way(): InstallWay {
  const nav = navigator
  if (isInstalled()) return 'none'
  if (event) return 'dialog'
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1) ? 'steps' : 'none'
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useInstallWay = () => useSyncExternalStore<InstallWay>(subscribe, way, () => 'none')

export async function showInstallDialog() {
  const e = event
  event = null // it works only once
  await e?.prompt()
  tell()
}
