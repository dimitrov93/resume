import { openHome } from './home.ts'
import type { SaidTask } from './said'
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
/** The tasks that the AI understood and nobody has saved yet. */
export type TaskDraft = { id: string; heard: string; tasks: SaidTask[] }

/** More than this would fill the menu; the oldest goes. */
const MAX = 8

/** Drafts from before there were several households go to the first one that is opened. */
function fromBefore(name: string, me: string) {
  const old = localStorage.getItem(`${name}:${me}`)
  if (old) localStorage.removeItem(`${name}:${me}`)
  return old
}

/** The drafts of one kind, kept on this phone under `name` for each person and household; an empty one is not read back. */
function draftBox<D extends { id: string }>(name: string, isFull: (draft: D) => boolean) {
  const none: D[] = []
  let known: { key: string; drafts: D[] } | null = null
  const watchers = new Set<() => void>()
  const keyOf = (me: string) => `${name}:${me}:${openHome()}`

  /** The drafts of one person, the newest first. */
  const of = (me: string): D[] => {
    if (typeof window === 'undefined') return none
    const key = keyOf(me)
    if (known?.key === key) return known.drafts
    let drafts = none
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? fromBefore(name, me) ?? '[]')
      if (Array.isArray(saved)) drafts = (saved as D[]).filter(isFull)
    } catch {}
    known = { key, drafts }
    return drafts
  }
  const write = (me: string, drafts: D[]) => {
    const key = keyOf(me)
    known = { key, drafts }
    try {
      localStorage.setItem(key, JSON.stringify(drafts))
    } catch {} // Without storage they last until the app is closed.
    watchers.forEach((w) => w())
  }
  return {
    of,
    watch: (watcher: () => void) => {
      watchers.add(watcher)
      return () => void watchers.delete(watcher)
    },
    /** Adds a draft or changes the one with the same id, which keeps its place. */
    keep: (me: string, draft: D) => {
      const old = of(me)
      write(me, old.some((d) => d.id === draft.id) ? old.map((d) => (d.id === draft.id ? draft : d)) : [draft, ...old].slice(0, MAX))
    },
    drop: (me: string, id: string) => write(me, of(me).filter((d) => d.id !== id)),
  }
}
export type DraftBox<D extends { id: string }> = ReturnType<typeof draftBox<D>>

export const listDrafts = draftBox<Draft>('house-ai-drafts', (d) => d.picks.length > 0)
export const taskDrafts = draftBox<TaskDraft>('house-ai-tasks', (d) => d.tasks.length > 0)

type Titled = { named: string | null; picks: { product: { title: string } }[] }
/** The name of the list, or the first products. */
export const draftTitle = (d: Titled) => d.named ?? d.picks.slice(0, 3).map((p) => p.product.title).join(', ')

/** What was said in the sheet of a new task, on its way to the page that understands it. */
let voice: File | null = null
export const giveVoice = (said: File) => void (voice = said)
export const hasVoice = () => !!voice
export function takeVoice() {
  const said = voice
  voice = null
  return said
}
