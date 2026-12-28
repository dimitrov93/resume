import type { Pick } from './useWishes'

/** What the AI found and nobody has put on a list yet. It stays on this phone until it is added or deleted. */
export type Draft = {
  id: string
  /** What was said. */
  heard: string
  /** The name of the list that was asked for. */
  named: string | null
  /** The list that was open. */
  listId: string | null
  picks: Pick[]
}
/** More than this would fill the menu; the oldest goes. */
const MAX = 8
const NAME = 'house-ai-drafts'
const NONE: Draft[] = []

let known: { me: string; drafts: Draft[] } | null = null
const watchers = new Set<() => void>()

/** The drafts of one person, the newest first. */
export function draftsOf(me: string): Draft[] {
  if (typeof window === 'undefined') return NONE
  if (known?.me === me) return known.drafts
  let drafts = NONE
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(`${NAME}:${me}`) ?? '[]')
    if (Array.isArray(saved)) drafts = (saved as Draft[]).filter((d) => d.picks.length)
  } catch {}
  known = { me, drafts }
  return drafts
}
function write(me: string, drafts: Draft[]) {
  known = { me, drafts }
  try {
    localStorage.setItem(`${NAME}:${me}`, JSON.stringify(drafts))
  } catch {} // Without storage they last until the app is closed.
  watchers.forEach((w) => w())
}
export function watchDrafts(watcher: () => void) {
  watchers.add(watcher)
  return () => void watchers.delete(watcher)
}

/** Adds a draft or changes the one with the same id, which keeps its place. */
export function keepDraft(me: string, draft: Draft) {
  const old = draftsOf(me)
  write(me, old.some((d) => d.id === draft.id) ? old.map((d) => (d.id === draft.id ? draft : d)) : [draft, ...old].slice(0, MAX))
}
export const dropDraft = (me: string, id: string) => write(me, draftsOf(me).filter((d) => d.id !== id))

type Titled = { named: string | null; picks: { product: { title: string } }[] }
/** The name of the list, or the first products. */
export const draftTitle = (d: Titled) => d.named ?? d.picks.slice(0, 3).map((p) => p.product.title).join(', ')
