'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { basicKey, type Product } from './catalog'
import { useStore } from './store'
import type { Aisle, ShoppingItem } from './types'

/** An item typed by hand counts as the plain product with that name. */
const find = (items: ShoppingItem[], key: string, listId: string | null) =>
  items.find((s) => (s.product_key ?? basicKey(s.name)) === key && !s.bought_at && s.list_id === listId)

/**
 * How many of each product are on a list. Taps show at once; the last number is saved half a second later,
 * so tapping + five times makes one request.
 */
export function useCounts(listId: string | null) {
  const store = useStore()
  const latest = useRef(store)
  const [draft, setDraft] = useState<Record<string, number>>({})
  const waiting = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; run: () => void }>())
  const saving = useRef(Promise.resolve())

  useEffect(() => {
    latest.current = store
  }, [store])
  useEffect(() => {
    const jobs = waiting.current
    return () => jobs.forEach((job) => { clearTimeout(job.timer); job.run() })
  }, [])

  const countOf = (key: string) => draft[key] ?? find(store.data.shopping, key, listId)?.count ?? 0

  const setCount = useCallback((product: Product, count: number, aisle: Aisle) => {
    const { key } = product
    const next = Math.max(0, Math.min(999, count))
    setDraft((d) => ({ ...d, [key]: next }))
    const run = () => {
      waiting.current.delete(key)
      // One at a time, so a quick add and remove can't pass each other.
      saving.current = saving.current.then(async () => {
        const { data, add, edit, remove } = latest.current
        const row = find(data.shopping, key, listId)
        if (row && next) await edit('shopping', row.id, { count: next, in_cart: false })
        else if (row) await remove('shopping', row.id)
        else if (next) await add('shopping', { name: product.title, aisle, count: next, product_key: key, chains: product.chains.length === 3 ? [] : product.chains, list_id: listId })
        // Let the refreshed list reach `latest` before the next job reads it.
        await new Promise((done) => setTimeout(done, 30))
        if (!waiting.current.has(key)) setDraft((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== key)))
      })
    }
    clearTimeout(waiting.current.get(key)?.timer)
    waiting.current.set(key, { timer: setTimeout(run, 500), run })
  }, [listId])

  return { countOf, setCount }
}
