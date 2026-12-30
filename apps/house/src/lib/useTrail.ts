import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { backFrom, placeOf, swapped, visit, type Trail } from './trail'

const EMPTY: Trail = []
/** Kept while the app is open; after a reload every arrow goes to its usual page. */
let trail = EMPTY
/** The page an arrow is on its way to. */
let going: string | null = null
/** The phone went back or forward by itself. */
let moved = false
/** The page that was opened last, and when, if it was a new step. */
let last = { url: '', added: 0 }
const watchers = new Set<() => void>()
const watch = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}
const set = (next: Trail) => {
  trail = next
  watchers.forEach((w) => w())
}
const address = () => window.location.pathname + window.location.search

/** A tab of the main menu starts from the beginning. */
export function startTrail(href: string) {
  going = null
  set([href])
}

const useHere = () => {
  const path = usePathname()
  const query = useSearchParams().toString()
  return query ? `${path}?${query}` : path
}

/** Follows which pages are opened. Once, before the pages themselves. */
export function useFollowTrail() {
  const here = useHere()
  const router = useRouter()
  useEffect(() => {
    if (going && going !== here) return
    going = null
    const known = trail.some((u) => placeOf(u) === placeOf(here))
    last = { url: here, added: known ? 0 : performance.now() }
    set(moved && !known ? [here] : visit(trail, here))
    moved = false
  }, [here])
  useEffect(() => {
    const onMove = () => {
      // The page can be shown before or after this is called.
      if (last.url !== address()) moved = true
      else if (last.added && performance.now() - last.added < 100) set([last.url])
      // The steps of the phone are not always the same as ours.
      if (going && address() !== going) router.replace(going)
    }
    window.addEventListener('popstate', onMove)
    return () => window.removeEventListener('popstate', onMove)
  }, [router])
}

/** Opens `url` in the place of this page, which is done: nothing goes back to it. */
export function useSwap() {
  const router = useRouter()
  return useCallback((url: string) => {
    if (placeOf(url) !== placeOf(address())) set(swapped(trail, url))
    router.replace(url)
  }, [router])
}

/** The arrow of a page: to where it was opened from, or to `usual`. Null when there is neither. */
export function useBack(usual?: string) {
  const here = useHere()
  const swap = useSwap()
  const router = useRouter()
  const steps = useSyncExternalStore(watch, () => trail, () => EMPTY)
  const back = backFrom(steps, here, usual)
  const to = back?.to ?? usual
  if (!to) return null
  const go = () => {
    if (!back) return swap(to)
    going = back.to
    set(visit(trail, back.to))
    window.history.go(-back.steps)
    // In case the phone has no such step.
    setTimeout(() => going === back.to && address() !== going && router.replace(going), 500)
  }
  return { to, go }
}
