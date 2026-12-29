'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Products } from '@/components/shopping/Products'
import { QuickAdd } from '@/components/shopping/QuickAdd'
import { SearchField } from '@/components/shopping/Search'
import { SHELVES, Shelves } from '@/components/shopping/Shelves'
import { StorePicker } from '@/components/shopping/StoreMenu'
import { onlyStoreFor, storesFor, type Chain } from '@/lib/catalog'
import { addUrl } from '@/lib/items'
import { products } from '@/lib/text'
import { useBought } from '@/lib/useBought'
import type { Target } from '@/lib/useCounts'

/** The page for adding products to a recipe: search, what is bought often, and the shelves. `home` is the page it is for. */
export function AddProducts({ target: { store: usual, ...rest }, home, shelf, count }: { target: Target; home: string; shelf: string; count: number }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  // Picking a store here is only for what is added from now on; the rest of the list stays as it is.
  const [picked, setPicked] = useState<{ store: Chain | null } | null>(null)
  const bought = useBought()
  const searching = !!q.trim()
  const open = SHELVES.find((s) => s.id === shelf)
  const groupId = searching ? null : (open?.id ?? null)
  const wanted = picked ? picked.store : usual
  // A drugstore has no fruit: its choice waits for a shelf that it has.
  const target = { ...rest, store: storesFor(groupId).some((s) => s.value === wanted) ? wanted : null } as Target
  useEffect(() => { window.scrollTo(0, 0) }, [shelf, searching, target.store])
  const back = () => {
    if (q) return setQ('')
    router.replace(open ? addUrl(home) : home)
  }
  return (
    <main className="page focused pt-0!">
      <div className="sticky top-0 z-30 -mx-[18px] bg-ground px-[18px] pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5">
        <div className="flex items-center gap-2.5">
          <button aria-label="Назад" onClick={back} className="press grid size-13 shrink-0 place-items-center rounded-[18px] bg-white"><Icon name="back" size={22} weight={2.8} /></button>
          <SearchField value={q} onChange={setQ} />
        </div>
        {(searching || open) && (
          <div className="mt-2.5 flex min-h-12 items-center justify-between gap-3">
            <h2 className="min-w-0 pl-1 text-[22px]! leading-[26px]!">{searching ? 'Намерени' : open!.name}</h2>
            {!onlyStoreFor(groupId) && <div className="shrink-0"><StorePicker groupId={groupId} store={target.store} onPick={(store) => setPicked({ store })} /></div>}
          </div>
        )}
      </div>
      <h1 className="sr-only">Добавяне на продукти</h1>
      {searching || open ? (
        <Products target={target} bought={bought} groupId={open?.id ?? SHELVES[0].id} q={q} />
      ) : (
        <>
          <h2 className="mx-1 mt-2 mb-2.5">Бързо добавяне</h2>
          <QuickAdd target={{ ...rest, store: usual } as Target} />
          <h2 className="mx-1 mt-6 mb-2.5">Рафтове</h2>
          <Shelves onOpen={(id) => router.replace(addUrl(home, id))} />
        </>
      )}
      <div className="foot at-bottom"><button onClick={() => router.replace(home)} className="main-btn">{count ? `Готово, ${products(count)}` : 'Готово'}</button></div>
    </main>
  )
}
