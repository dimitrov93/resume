import { useSyncExternalStore } from 'react'

/** Whether Начало is the living house: chosen in Профил, kept on this phone, on until it is switched off. */
const KEY = 'alive-home'
const watchers = new Set<() => void>()
/** The phone could not draw it; tried again when the app is opened next. */
let broken = false

const read = () => {
  if (broken) return false
  try {
    return localStorage.getItem(KEY) !== '0'
  } catch {
    return true
  }
}
const tell = () => watchers.forEach((w) => w())
const watch = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}
export const useAlive = () => useSyncExternalStore(watch, read, () => false)
export function setAlive(on: boolean) {
  broken = false
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {}
  tell()
}
export function aliveFailed() {
  broken = true
  tell()
}
