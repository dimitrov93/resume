import { useSyncExternalStore } from 'react'

/** A task or a list that was finished a moment ago; it stays in its place until its tick or the confetti is seen. */
let party: string | null = null
const watchers = new Set<() => void>()
const tell = () => watchers.forEach((w) => w())
const watch = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}

export function celebrate(task: string, ms = 1300) {
  party = task
  tell()
  setTimeout(() => {
    if (party !== task) return
    party = null
    tell()
  }, ms)
}
export const useParty = () => useSyncExternalStore(watch, () => party, () => null)

/** Which lists a person opened or closed; kept while the app is open. */
export const unfolded = new Map<string, boolean>()
