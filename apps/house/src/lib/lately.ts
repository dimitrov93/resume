import { useSyncExternalStore } from 'react'

/** A list that was finished a moment ago; it stays in its place until the confetti falls. */
let party: string | null = null
const watchers = new Set<() => void>()
const tell = () => watchers.forEach((w) => w())
const watch = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}

export function celebrate(task: string) {
  party = task
  tell()
  setTimeout(() => {
    if (party !== task) return
    party = null
    tell()
  }, 1300)
}
export const useParty = () => useSyncExternalStore(watch, () => party, () => null)

/** Which lists a person opened or closed; kept while the app is open. */
export const unfolded = new Map<string, boolean>()
