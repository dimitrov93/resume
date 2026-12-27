'use client'

import { supabase } from './supabase'

/** Pairs with the private key that only the server has. */
const PUBLIC_KEY = 'BDmu4_AXY0iOQXLGrQ5OgOBIz3S2mD13y1QvRFmOwPIi60yo1-lsWg4BiZi56vUrxaCk5iyZK0hErgeq_LobpcU'
export type PushState = 'on' | 'off' | 'blocked' | 'install' | 'none'

const bytes = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const text = (key: ArrayBuffer | null) => btoa(String.fromCharCode(...new Uint8Array(key ?? new ArrayBuffer()))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export async function pushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    // An iPhone allows notifications only for an app on the Home Screen.
    return /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'install' : 'none'
  if (Notification.permission === 'denied') return 'blocked'
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
  if (!sub || Notification.permission !== 'granted') return 'off'
  const { data } = await supabase.from('push_subscriptions').select('endpoint').eq('endpoint', sub.endpoint).limit(1)
  return data?.length ? 'on' : 'off'
}

/** Has to run right after a tap, or the browser does not ask. */
export async function turnOn(): Promise<PushState | 'failed'> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off'
  try {
    const { pushManager } = await navigator.serviceWorker.ready
    const make = () => pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUBLIC_KEY) })
    const save = async (s: PushSubscription) => !(await supabase.from('push_subscriptions').upsert({ endpoint: s.endpoint, p256dh: text(s.getKey('p256dh')), auth: text(s.getKey('auth')) })).error
    const old = await pushManager.getSubscription()
    if (old && (await save(old))) return 'on'
    // Left from another person on this phone; it can't be taken over, so make a new one.
    await old?.unsubscribe()
    return (await save(await make())) ? 'on' : 'failed'
  } catch {
    return 'failed'
  }
}

export async function turnOff(): Promise<PushState | 'failed'> {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (!sub) return 'off'
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  if (error) return 'failed'
  await sub.unsubscribe().catch(() => false)
  return 'off'
}
