'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Products } from '@/components/shopping/Products'
import { QuickAdd } from '@/components/shopping/QuickAdd'
import { SearchField } from '@/components/shopping/Search'
import { SHELVES, Shelves } from '@/components/shopping/Shelves'
import { addUrl } from '@/lib/items'
import { products } from '@/lib/text'
import type { Target } from '@/lib/useCounts'

/** The page for adding products to a list or a recipe: search, what is bought often, and the shelves. `home` is the page it is for. */
export function AddProducts({ target, home, shelf, count }: { target: Target; home: string; shelf: string; count: number }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const searching = !!q.trim()
  const open = SHELVES.find((s) => s.id === shelf)
  useEffect(() => { window.scrollTo(0, 0) }, [shelf, searching])
  const back = () => {
    if (q) return setQ('')
    router.replace(open ? addUrl(home) : home)
  }
  return (
    <main className="page focused pt-0!">
      <div className="sticky top-0 z-20 -mx-[18px] flex items-center gap-2.5 bg-ground px-[18px] pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5">
        <button aria-label="Назад" onClick={back} className="press grid size-13 shrink-0 place-items-center rounded-[18px] bg-white"><Icon name="back" size={22} weight={2.8} /></button>
        <SearchField value={q} onChange={setQ} />
      </div>
      <h1 className="sr-only">Добавяне на продукти</h1>
      {searching || open ? (
        <>
          {!searching && <h2 className="mx-1 mt-2 text-[26px]! leading-8!">{open!.name}</h2>}
          <Products target={target} groupId={open?.id ?? SHELVES[0].id} q={q} />
        </>
      ) : (
        <>
          <h2 className="mx-1 mt-2 mb-2.5">Бързо добавяне</h2>
          <QuickAdd target={target} />
          <h2 className="mx-1 mt-6 mb-2.5">Рафтове</h2>
          <Shelves onOpen={(id) => router.replace(addUrl(home, id))} />
        </>
      )}
      <div className="foot at-bottom"><button onClick={() => router.replace(home)} className="main-btn">{count ? `Готово, ${products(count)}` : 'Готово'}</button></div>
    </main>
  )
}
