'use client'

import { useSyncExternalStore } from 'react'
import { draftsOf, watchDrafts } from './drafts'
import { useStore } from './store'

/** What was told to the AI and is still waiting to be added. */
export function useDrafts() {
  const { me } = useStore()
  return useSyncExternalStore(watchDrafts, () => draftsOf(me), () => draftsOf(me))
}
