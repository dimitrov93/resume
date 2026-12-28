'use client'

import { useSyncExternalStore } from 'react'
import type { DraftBox } from './drafts'
import { useStore } from './store'

/** What was told to the AI and is still waiting to be saved. */
export function useDrafts<D extends { id: string }>(box: DraftBox<D>): D[] {
  const { me } = useStore()
  return useSyncExternalStore(box.watch, () => box.of(me), () => box.of(me))
}
