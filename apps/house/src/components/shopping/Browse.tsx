'use client'

import { useEffect, useRef, useState } from 'react'
import { Products } from '@/components/shopping/Products'
import { SearchField } from '@/components/shopping/Search'
import { ALL, RECEIPT_SHELF, SHELVES, ShelfRow } from '@/components/shopping/Shelves'
import { boughtIn } from '@/lib/bought'
import { CHAINS, GROUPS, storesFor } from '@/lib/catalog'
import type { Target } from '@/lib/useCounts'
import { useBought } from '@/lib/useBought'

/** All groups, one after another; the next one loads when the end of the last one comes near. */
function Everything({ target }: { target: Target }) {
  const [count, setCount] = useState(1)
  return GROUPS.slice(0, count).map((g, n) => <Products key={g.id} brief target={target} groupId={g.id} q="" onEnd={() => setCount((now) => Math.max(now, n + 2))} />)
}

/** Products to add: a search, the shelves in a row and what is on the open one. With a store, only its shelves and products. */
export function Browse({ target }: { target: Target }) {
  const { store } = target
  const bought = useBought()
  const [first, ...rest] = store ? SHELVES.filter((s) => storesFor(s.id).some((c) => c.value === store)) : [{ id: ALL, name: 'Всички' }, ...SHELVES]
  const shelves = boughtIn(bought, store).length ? [first, RECEIPT_SHELF, ...rest] : [first, ...rest]
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(first.id)
  const searching = !!q.trim()
  const top = useRef<HTMLDivElement>(null)
  // The answers are short and long by turns; keep the field in sight.
  useEffect(() => { if (searching) top.current?.scrollIntoView() }, [searching])
  return (
    <>
      <div ref={top} className="below-top"><SearchField value={q} onChange={setQ} hint={store ? `Търси в ${CHAINS[store]}` : undefined} /></div>
      {!searching && <ShelfRow shelves={shelves} open={open} onOpen={setOpen} />}
      {open === ALL && !searching ? <Everything target={target} /> : <Products target={target} bought={bought} groupId={open === ALL ? GROUPS[0].id : open} q={q} />}
    </>
  )
}
