'use client'

import { supabase } from './supabase'

/** Pairs with the private key that only the server has. */
const PUBLIC_KEY = 'BDmu4_AXY0iOQXLGrQ5OgOBIz3S2mD13y1QvRFmOwPIi60yo1-lsWg4BiZi56vUrxaCk5iyZK0hErgeq_LobpcU'
/** What a phone can get: the new prices in the morning, the reminders of the tasks, what runs out for the cars, what the pets need, what is ahead for the children. */
export type PushKind = 'prices' | 'tasks' | 'cars' | 'pets' | 'kids'
type Wanted = Record<PushKind, boolean>
/** `ready`: this phone can get notifications, whether or not some are on. */
export type PushState = Wanted & { phone: 'ready' | 'blocked' | 'install' | 'none' }

const NOTHING: Wanted = { prices: false, tasks: false, cars: false, pets: false, kids: false }
const ALL: Wanted = { prices: true, tasks: true, cars: true, pets: true, kids: true }
const bytes = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const text = (key: ArrayBuffer | null) => btoa(String.fromCharCode(...new Uint8Array(key ?? new ArrayBuffer()))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const subscription = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
/** What this phone gets from the household that is open. An error is not "nothing is on": taken as such, it would turn off what the phone already gets. */
async function wantedBy(sub: PushSubscription): Promise<Wanted | undefined> {
  const { data, error } = await supabase.from('push_subscriptions').select('prices, tasks, cars, pets, kids').eq('endpoint', sub.endpoint).limit(1)
  if (error) throw error
  return data[0]
}

export async function pushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    // An iPhone allows notifications only for an app on the Home Screen.
    return { ...NOTHING, phone: /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'install' : 'none' }
  if (Notification.permission === 'denied') return { ...NOTHING, phone: 'blocked' }
  const sub = await subscription()
  const wanted = sub && Notification.permission === 'granted' && (await wantedBy(sub).catch(() => undefined))
  return { ...NOTHING, ...wanted, phone: 'ready' }
}

/** One kind, or all of them. Has to run right after a tap, or the browser does not ask. Returns null when it failed. */
export async function turnOn(kind?: PushKind): Promise<PushState | null> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return { ...NOTHING, phone: permission === 'denied' ? 'blocked' : 'ready' }
  try {
    const { pushManager } = await navigator.serviceWorker.ready
    const make = () => pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUBLIC_KEY) })
    const old = await pushManager.getSubscription()
    const wanted: Wanted = { ...NOTHING, ...(old && (await wantedBy(old))), ...(kind ? { [kind]: true } : ALL) }
    const save = async (s: PushSubscription) =>
      !(await supabase.from('push_subscriptions').upsert({ endpoint: s.endpoint, p256dh: text(s.getKey('p256dh')), auth: text(s.getKey('auth')), ...wanted })).error
    if (old && (await save(old))) return { ...wanted, phone: 'ready' }
    // Left from another person on this phone; it can't be taken over, so make a new one.
    await old?.unsubscribe()
    return (await save(await make())) ? { ...wanted, phone: 'ready' } : null
  } catch {
    return null
  }
}

/** One kind, or all of them. Returns null when it failed. */
export async function turnOff(kind?: PushKind): Promise<PushState | null> {
  try {
    const sub = await subscription()
    if (!sub) return { ...NOTHING, phone: 'ready' }
    const wanted: Wanted = { ...NOTHING, ...(await wantedBy(sub)), ...(kind ? { [kind]: false } : NOTHING) }
    const phones = supabase.from('push_subscriptions')
    const keep = wanted.prices || wanted.tasks || wanted.cars || wanted.pets || wanted.kids
    const { error } = await (keep ? phones.update(wanted) : phones.delete()).eq('endpoint', sub.endpoint)
    if (error) return null
    // The subscription stays: another household may be using it.
    return { ...wanted, phone: 'ready' }
  } catch {
    return null
  }
}

/** The people whose phones get the reminders; null when it is not known. */
export const remindedMembers = async (): Promise<string[] | null> => (await supabase.rpc('reminded_members')).data
