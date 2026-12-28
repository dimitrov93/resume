'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Icon } from '@/components/Icon'
import { ReceiptLink } from '@/components/receipts/ReceiptLink'
import { Chosen } from '@/components/shopping/Chosen'
import { Compare } from '@/components/shopping/Compare'
import { InStore } from '@/components/shopping/InStore'
import { ItemSheet } from '@/components/shopping/ItemSheet'
import { ListSheet } from '@/components/shopping/ListSheet'
import { PazarTabs } from '@/components/shopping/PazarTabs'
import { PricesLink } from '@/components/shopping/PricesLink'
import { Products, ToList } from '@/components/shopping/Products'
import { SearchBar, SearchField } from '@/components/shopping/Search'
import { Pill, PillRow, Segmented } from '@/components/ui'
import { STORES, keyOfItem } from '@/lib/catalog'
import { MAIN_LIST, allLists, itemsOnList, listUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import type { ShoppingItem } from '@/lib/types'
import { aboutTotal, fairTotal, roundMoney } from '@/lib/units'
import { useCatalogScroll } from '@/lib/useCatalogScroll'
import { useListStore } from '@/lib/useListStore'
import { useProductSettings } from '@/lib/useProductSettings'
import { useSetAmount } from '@/lib/useSetAmount'

function Shopping() {
  const { data, add, editMany, remove, say } = useStore()
  const setAmount = useSetAmount('shopping')
  const { switchUnit } = useProductSettings()
  const router = useRouter()
  const listParam = useSearchParams().get('list')
  const list = data.shopping_lists.find((l) => l.id === listParam)
  const listId = list?.id ?? null
  const name = list?.name ?? MAIN_LIST
  const [sheet, setSheet] = useState<ShoppingItem | 'list' | 'new-list' | 'compare' | null>(null)

  const [q, setQ] = useState('')
  const searching = !!q.trim()

  const { catalog, deep, toTop } = useCatalogScroll()
  const toList = () => {
    setQ('')
    toTop(!searching)
  }

  // Null = not chosen: carry on shopping when something is already in the cart.
  const [mode, setMode] = useState<boolean | null>(null)
  const open = (id: string | null) => {
    setMode(null)
    router.replace(listUrl(id), { scroll: false })
  }
  const left = (id: string | null) => itemsOnList(data, id).filter((s) => !s.in_cart).length
  const items = itemsOnList(data, listId)
  const inCart = items.filter((s) => s.in_cart)
  const { store, pick } = useListStore(listId, items)
  const shopping = items.length > 0 && (mode ?? inCart.length > 0)
  const pickMode = (next: boolean) => {
    setMode(next)
    setQ('')
    toTop()
  }

  const finish = async () => {
    const ids = inCart.map((s) => s.id)
    const trip = crypto.randomUUID()
    const now = new Date().toISOString()
    setMode(null)
    toTop()
    void add('shopping_trips', { id: trip, name, finished_at: now, items: ids.length, total: roundMoney(fairTotal(inCart)) || null })
    if (!(await editMany('shopping', ids, { bought_at: now, trip_id: trip, list_id: null }, trip))) return
    say('Купеното е в „История“.', () => void editMany('shopping', ids, { bought_at: null, trip_id: null, list_id: listId }).then((ok) => ok && remove('shopping_trips', trip)))
  }

  if (shopping) return <InStore name={name} items={items} onFinish={() => void finish()} onBack={() => pickMode(false)} />

  return (
    <main className="page pt-0! [overflow-anchor:none]">
      <SearchBar><SearchField value={q} onChange={setQ} /></SearchBar>
      {searching ? (
        <p className="note mx-1 truncate">Към списък „{name}“</p>
      ) : (
        <>
          <PazarTabs at="/pazar" />
          <div className="mx-1 mt-3 flex min-h-11 items-center justify-between gap-3">
            <h1 className="min-w-0 truncate">{name}</h1>
            {list && <button aria-label="Промени списъка" onClick={() => setSheet('list')} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-mist text-pine"><Icon name="pencil" size={22} /></button>}
          </div>

          <PillRow label="Списъци">
            {allLists(data).map((l) => (
              <Pill key={l.id ?? 'main'} on={l.id === listId} onPick={() => open(l.id)}>
                {l.name}{left(l.id) > 0 && <span className="opacity-75">{left(l.id)}</span>}
              </Pill>
            ))}
            <button onClick={() => setSheet('new-list')} className="soft-btn h-11 shrink-0 px-4 text-[16px] whitespace-nowrap">+ Нов списък</button>
          </PillRow>

          <h2 className="mx-1 mt-4 mb-2 text-[17px]!">Откъде ще пазаруваш?</h2>
          <Segmented label="Откъде ще пазаруваш" options={STORES} value={store} onPick={(next) => void pick(next)} />
          {items.length > 0 && <button onClick={() => setSheet('compare')} className="soft-btn mt-2 h-11 w-full text-[16px]">Сравни веригите</button>}

          {items.length > 0 ? (
            <Chosen
              title="Избрани"
              items={items}
              onOpen={setSheet}
              onAmount={setAmount}
              onUnit={(s, unit) => void switchUnit(keyOfItem(s), s.name, unit)}
              action={inCart.length ? `Продължи пазаруването (${inCart.length} от ${items.length})` : 'Започни пазаруването'}
              onAction={() => pickMode(true)}
            />
          ) : (
            <p className="mx-1 mt-4 text-soft">Списъкът е празен. Избери от продуктите отдолу или напиши нещо в търсачката.</p>
          )}

          <ReceiptLink />
          <PricesLink />
          <h2 className="mx-1 mt-8 text-[24px]!">Продукти от магазините</h2>
        </>
      )}
      <div ref={catalog}>
        <Products key={listId} target={{ list: listId, store }} q={q} onStore={(next) => void pick(next)} />
      </div>
      {(searching || deep) && <ToList count={items.length} total={aboutTotal(items)} onClick={toList} />}
      {sheet === 'compare' && <Compare items={items} store={store} onPick={(next) => void pick(next)} onClose={() => setSheet(null)} />}
      {sheet === 'new-list' && <ListSheet onOpen={open} onClose={() => setSheet(null)} />}
      {sheet === 'list' && list && <ListSheet list={list} onOpen={open} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === 'object' && <ItemSheet item={sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}

export default function ShoppingPage() {
  return (
    <Suspense>
      <Shopping />
    </Suspense>
  )
}
