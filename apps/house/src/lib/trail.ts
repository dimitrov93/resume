/** The pages that lead to the open one, oldest first; it starts again with every tab of the main menu. */
export type Trail = readonly string[]

/** What does not make another page: which list or draft is open in it. */
const DETAILS = new Set(['list', 'chernova', 'trip', 'pokani', 'add', 'task'])
const pathOf = (url: string) => url.split('?')[0]
/** The same for addresses that show the same page: another list or another store is not a step further. */
export function placeOf(url: string) {
  const names = [...new URLSearchParams(url.split('?')[1]).keys()].filter((name) => !DETAILS.has(name))
  return [pathOf(url), ...names.sort()].join(' ')
}
const indexOf = (trail: Trail, url: string) => trail.findIndex((u) => placeOf(u) === placeOf(url))

/** A page was opened. One that is already on the way is a return to it. */
export function visit(trail: Trail, url: string): Trail {
  const at = indexOf(trail, url)
  return [...(at < 0 ? trail : trail.slice(0, at)), url]
}

/** The open page gives its place to `url`, so nothing goes back to it. */
export const swapped = (trail: Trail, url: string): Trail => visit(trail.slice(0, -1), url)

/**
 * Where the arrow of the page `here` goes and how many steps that is, or null when it was not opened from another one.
 * `usual` is where it goes then. A main page (whose `usual` has another path) does not go back to a page inside it.
 */
export function backFrom(trail: Trail, here: string, usual?: string) {
  const at = indexOf(trail, here)
  for (let i = at - 1; i >= 0; i--) {
    if (usual && pathOf(usual) !== pathOf(here) && pathOf(trail[i]) === pathOf(here)) continue
    return { to: trail[i], steps: at - i }
  }
  return null
}
