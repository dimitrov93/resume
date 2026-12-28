'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { AddProducts } from '@/components/shopping/AddProducts'
import { EmptyBasket } from '@/components/shopping/EmptyBasket'
import { InStore } from '@/components/shopping/InStore'
import { ItemList } from '@/components/shopping/ItemList'
import { ItemSheet } from '@/components/shopping/ItemSheet'
import { PazarHeader } from '@/components/shopping/PazarHeader'
import { QuickAdd } from '@/components/shopping/QuickAdd'
import { StoreMenu } from '@/components/shopping/StoreMenu'
import { keyOfItem } from '@/lib/catalog'
import { MAIN_LIST, addUrl, itemsOnList, listUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import type { ShoppingItem } from '@/lib/types'
import { aboutTotal, fairTotal, roundMoney } from '@/lib/units'
import { useListStore } from '@/lib/useListStore'
import { useProductSettings } from '@/lib/useProductSettings'
import { useSetAmount } from '@/lib/useSetAmount'

function Shopping({ listId, name }: { listId: string | null; name: string }) {
  const { data, add, editMany, remove, say } = useStore()
  const setAmount = useSetAmount('shopping')
  const { switchUnit } = useProductSettings()
  const router = useRouter()
  const shelf = useSearchParams().get('add')
  const [sheet, setSheet] = useState<ShoppingItem | null>(null)

  // Null = not chosen: carry on shopping when something is already in the cart.
  const [mode, setMode] = useState<boolean | null>(null)
  const items = itemsOnList(data, listId)
  const inCart = items.filter((s) => s.in_cart)
  const { store, pick } = useListStore(listId, items)
  const shopping = !shelf && items.length > 0 && (mode ?? inCart.length > 0)
  useEffect(() => { window.scrollTo(0, 0) }, [shopping])

  const finish = async (receipt: boolean) => {
    const ids = inCart.map((s) => s.id)
    const trip = crypto.randomUUID()
    const now = new Date().toISOString()
    setMode(null)
    void add('shopping_trips', { id: trip, name, finished_at: now, items: ids.length, total: roundMoney(fairTotal(inCart)) || null })
    if (!(await editMany('shopping', ids, { bought_at: now, trip_id: trip, list_id: null }, trip))) return
    if (receipt) return router.push(`/pazar/belezhka?trip=${trip}`)
    say('Купеното е в „История“.', () => void editMany('shopping', ids, { bought_at: null, trip_id: null, list_id: listId }).then((ok) => ok && remove('shopping_trips', trip)))
  }

  const home = listUrl(listId)
  const target = { list: listId, store }
  if (shelf) return <AddProducts target={target} home={home} shelf={shelf} count={items.length} />
  if (shopping) return <InStore items={items} onFinish={(receipt) => void finish(receipt)} onBack={() => setMode(false)} />

  return (
    <main className="page">
      <PazarHeader title={name} at={listId} />
      {items.length > 0 ? (
        <>
          <ItemList items={items} addHref={addUrl(home)} onEdit={setSheet} onAmount={setAmount} onUnit={(s, unit) => void switchUnit(keyOfItem(s), s.name, unit)} />
          <div className="foot">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <span className="shrink-0 pl-1 text-[20px] font-black tabular-nums">{aboutTotal(items) || 'без сбор'}</span>
              <StoreMenu items={items} store={store} onPick={(next) => void pick(next)} />
            </div>
            <button onClick={() => setMode(true)} className="main-btn flex items-center justify-center gap-2.5"><Icon name="basket" />{inCart.length ? 'Продължи пазаруването' : 'Започни пазаруването'}</button>
          </div>
        </>
      ) : (
        <>
          <div className="mt-6 text-center">
            <EmptyBasket />
            <h2 className="mt-4 text-[24px]! leading-[30px]!">Нищо за купуване</h2>
            <p className="mt-1 mb-4 text-soft">Докосни, каквото е свършило:</p>
            <QuickAdd target={target} center />
          </div>
          <div className="foot"><button onClick={() => router.push(addUrl(home))} className="main-btn flex items-center justify-center gap-2.5"><Icon name="plus" weight={3} />Добави продукти</button></div>
        </>
      )}
      {sheet && <ItemSheet item={sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}

function OpenList() {
  const { data } = useStore()
  const id = useSearchParams().get('list')
  const list = data.shopping_lists.find((l) => l.id === id)
  return <Shopping key={list?.id ?? 'main'} listId={list?.id ?? null} name={list?.name ?? MAIN_LIST} />
}

export default function ShoppingPage() {
  return (
    <Suspense>
      <OpenList />
    </Suspense>
  )
}
