'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { DraftRows } from '@/components/ai/DraftRows'
import { Icon } from '@/components/Icon'
import { Browse } from '@/components/shopping/Browse'
import { EmptyBasket } from '@/components/shopping/EmptyBasket'
import { InStore } from '@/components/shopping/InStore'
import { ItemList } from '@/components/shopping/ItemList'
import { ItemSheet } from '@/components/shopping/ItemSheet'
import { PazarHeader } from '@/components/shopping/PazarHeader'
import { QuickAdd } from '@/components/shopping/QuickAdd'
import { StoreMenu } from '@/components/shopping/StoreMenu'
import { CHAINS, CHAIN_IDS, keyOfItem } from '@/lib/catalog'
import { MAIN_LIST, aiUrl, basketUrl, itemsOnList, listUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import type { ShoppingItem } from '@/lib/types'
import { aboutTotal, fairTotal, roundMoney } from '@/lib/units'
import { useListStore } from '@/lib/useListStore'
import { useProductSettings } from '@/lib/useProductSettings'
import { useSetAmount } from '@/lib/useSetAmount'
import { useSwap } from '@/lib/useTrail'

function Shopping({ listId, name }: { listId: string | null; name: string }) {
  const { data, add, editMany, remove, say } = useStore()
  const setAmount = useSetAmount('shopping')
  const { switchUnit } = useProductSettings()
  const router = useRouter()
  const swap = useSwap()
  const params = useSearchParams()
  const chain = CHAIN_IDS.find((c) => c === params.get('magazin'))
  const basket = params.has('kosh')
  const [sheet, setSheet] = useState<ShoppingItem | null>(null)
  const all = useRef<HTMLHeadingElement>(null)

  // Null = not chosen: carry on shopping when something is already in the cart.
  const [mode, setMode] = useState<boolean | null>(null)
  const items = itemsOnList(data, listId)
  const inCart = items.filter((s) => s.in_cart)
  const { store, pick } = useListStore(listId, items)
  const home = listUrl(listId)
  const shopping = !chain && items.length > 0 && (mode ?? inCart.length > 0)
  useEffect(() => { window.scrollTo(0, 0) }, [shopping, chain, basket])
  // Nothing left in the basket: back to where products are added.
  const emptied = basket && !items.length
  useEffect(() => { if (emptied) swap(home) }, [emptied, home, swap])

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

  const leaveStore = () => {
    setMode(false)
    swap(basketUrl(listId))
  }
  if (shopping) return <InStore items={items} onFinish={(receipt) => void finish(receipt)} onBack={leaveStore} />

  if (basket && items.length)
    return (
      <main className="page">
        <PazarHeader title={name} at={listId} back={home} />
        <ItemList items={items} addHref={home} aiHref={aiUrl(listId)} onEdit={setSheet} onAmount={setAmount} onUnit={(s, unit) => void switchUnit(keyOfItem(s), s.name, unit)} />
        <div className="foot">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <span className="shrink-0 pl-1 text-[20px] font-black tabular-nums">{aboutTotal(items) || 'без сбор'}</span>
            <StoreMenu items={items} store={store} onPick={(next) => void pick(next)} />
          </div>
          <button onClick={() => setMode(true)} className="main-btn flex items-center justify-center gap-2.5"><Icon name="basket" />{inCart.length ? 'Продължи пазаруването' : 'Започни пазаруването'}</button>
        </div>
        {sheet && <ItemSheet item={sheet} onClose={() => setSheet(null)} />}
      </main>
    )

  const total = aboutTotal(items)
  return (
    <main className="page">
      <PazarHeader title={chain ? CHAINS[chain] : name} at={listId} store={chain} back={chain && home} />
      {chain ? (
        <Browse key={chain} target={{ list: listId, store: chain }} />
      ) : (
        <>
          <DraftRows className="mt-1 mb-4" />
          <div className="-mt-2 text-center">
            <EmptyBasket />
            <h2 aria-live="polite" className="mt-2 text-[24px]! leading-[30px]!">{items.length ? `${products(items.length)} за купуване` : 'Нищо за купуване'}</h2>
            <p className="mt-0.5 mb-3 text-soft">Докосни, каквото е свършило:</p>
            <QuickAdd target={{ list: listId, store }} center />
          </div>
          <h2 ref={all} className="mx-1 mt-6 mb-2.5 below-top text-[24px]! leading-[30px]!">Всички продукти</h2>
          <Browse key="all" target={{ list: listId, store: null }} />
        </>
      )}
      <div className="foot at-bottom">
        {items.length ? (
          <Link href={basketUrl(listId)} className="main-btn flex items-center justify-center gap-2.5"><Icon name="basket" /><span className="min-w-0 truncate">{products(items.length)}{total && `, ${total}`}</span></Link>
        ) : chain ? (
          <Link href={home} className="main-btn flex items-center justify-center">Готово</Link>
        ) : (
          <button onClick={() => all.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="main-btn flex items-center justify-center gap-2.5"><Icon name="plus" weight={3} />Добави продукти</button>
        )}
      </div>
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
