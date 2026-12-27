'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { ByAisle, Chosen, ChosenRow, StoreName } from '@/components/Chosen'
import { Icon } from '@/components/Icon'
import { ItemSheet } from '@/components/ItemSheet'
import { PazarTabs } from '@/components/PazarTabs'
import { PricesLink } from '@/components/PricesLink'
import { Products, SearchBar, SearchField, ToList } from '@/components/Products'
import { Compare } from '@/components/Compare'
import { Bar, Field, Segmented, Sheet, SheetForm } from '@/components/ui'
import { STORES } from '@/lib/catalog'
import { useStore } from '@/lib/store'
import type { ShoppingItem, ShoppingList } from '@/lib/types'
import { aboutTotal, fairTotal, showAmount } from '@/lib/units'
import { useCatalogScroll } from '@/lib/useCatalogScroll'
import { useListStore } from '@/lib/useListStore'
import { keyOfItem, useProductSettings } from '@/lib/useProductSettings'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function ListSheet({ list, onOpen, onClose }: { list?: ShoppingList; onOpen: (id: string | null) => void; onClose: () => void }) {
  const { add, edit, remove, say } = useStore()
  const [name, setName] = useState(list?.name ?? '')
  const save = async () => {
    const clean = cap(name.trim())
    if (!clean) {
      say('Напиши име на списъка.')
      return false
    }
    if (list) return edit('shopping_lists', list.id, { name: clean })
    const id = await add('shopping_lists', { name: clean })
    if (id) onOpen(id)
    return !!id
  }
  const drop = async () => {
    const ok = await remove('shopping_lists', list!.id)
    if (ok) onOpen(null)
    return ok
  }
  return (
    <Sheet title={list ? 'Списък' : 'Нов списък'} onClose={onClose}>
      <SheetForm save={save} remove={list && drop}>
        <Field label="Име" autoFocus={!list} placeholder="например Нова година" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        {list && <p className="text-[15px] leading-5 text-soft">Ако изтриеш списъка, се махат и продуктите в него.</p>}
      </SheetForm>
    </Sheet>
  )
}

function Shopping() {
  const { data, add, edit, editMany, editSoon, remove, say } = useStore()
  const { switchUnit } = useProductSettings()
  const router = useRouter()
  const listParam = useSearchParams().get('list')
  const list = data.shopping_lists.find((l) => l.id === listParam)
  const listId = list?.id ?? null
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
    router.replace(id ? `/pazar?list=${id}` : '/pazar', { scroll: false })
  }
  const left = (id: string | null) => data.shopping.filter((s) => !s.bought_at && !s.in_cart && s.list_id === id).length
  const items = data.shopping.filter((s) => !s.bought_at && s.list_id === listId)
  const toBuy = items.filter((s) => !s.in_cart)
  const inCart = items.filter((s) => s.in_cart)
  const { store, pick } = useListStore(listId, items)
  const shopping = items.length > 0 && (mode ?? inCart.length > 0)
  const pickMode = (next: boolean) => {
    setMode(next)
    setQ('')
    toTop()
  }

  const setAmount = (s: ShoppingItem, amount: number) => {
    if (amount) return editSoon('shopping', s.id, { amount })
    const row: Partial<ShoppingItem> = { ...s }
    delete row.id
    void remove('shopping', s.id)
    say(`Махнато: ${s.name}`, () => void add('shopping', row))
  }
  const finish = async () => {
    const ids = inCart.map((s) => s.id)
    const trip = crypto.randomUUID()
    const now = new Date().toISOString()
    setMode(null)
    toTop()
    void add('shopping_trips', { id: trip, name: list?.name ?? 'Пазар', finished_at: now, items: ids.length, total: fairTotal(inCart) ? Math.round(fairTotal(inCart) * 100) / 100 : null })
    if (!(await editMany('shopping', ids, { bought_at: now, trip_id: trip, list_id: null }, trip))) return
    say('Купеното е в „История“.', () => void editMany('shopping', ids, { bought_at: null, trip_id: null, list_id: listId }).then((ok) => ok && remove('shopping_trips', trip)))
  }

  /** In the store: one big target per product. */
  const shopRow = (s: ShoppingItem) => (
    <li key={s.id}>
      <button aria-pressed={s.in_cart} onClick={() => void edit('shopping', s.id, { in_cart: !s.in_cart })} className="press flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left">
        <span className={`grid size-8 shrink-0 place-items-center rounded-full border-[2.5px] ${s.in_cart ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge'}`}>{s.in_cart && <Icon name="check" size={20} weight={3.4} className="pop" />}</span>
        <span className={`min-w-0 flex-1 ${s.in_cart ? 'text-soft line-through decoration-2' : ''}`}>
          <span className="block text-[18px] leading-6 font-extrabold break-words">{s.name}<StoreName chains={s.chains} faded={s.in_cart} /></span>
          {s.qty && <span className="block text-[15px] leading-5 break-words text-soft">{s.qty}</span>}
        </span>
        <span className={`shrink-0 text-[17px] font-black whitespace-nowrap ${s.in_cart ? 'text-soft' : ''}`}>{showAmount(s.amount, s.unit)}</span>
      </button>
    </li>
  )

  if (shopping)
    return (
      <main className="page">
        <p className="mx-1 text-[15px] leading-5 font-bold text-soft">Пазаруване</p>
        <h1 className="mx-1 truncate">{list?.name ?? 'Пазар'}</h1>
        <div className="mx-1 mt-3 flex items-center gap-3">
          <Bar value={inCart.length / items.length} color="#1d9a70" />
          <span className="font-extrabold">{inCart.length} от {items.length}</span>
        </div>
        {aboutTotal(items) && <p className="mx-1 mt-1.5 flex justify-between gap-3 text-soft"><span>{aboutTotal(inCart) && `В количката ${aboutTotal(inCart)}`}</span><span>Общо {aboutTotal(items)}</span></p>}

        {toBuy.length > 0 ? (
          <section aria-label="За купуване" className="mt-4 rounded-[24px] bg-white pb-1.5"><ByAisle items={toBuy}>{shopRow}</ByAisle></section>
        ) : (
          <p className="mt-4 rounded-[24px] bg-leaf-tint p-4 text-[18px] font-extrabold text-leaf-ink">Всичко е взето.</p>
        )}
        {inCart.length > 0 && (
          <section>
            <h2 className="mx-1 mt-5 mb-2">Взети</h2>
            <ul className="rounded-[24px] border-2 border-line py-1">{inCart.map(shopRow)}</ul>
            <button onClick={() => void finish()} className="main-btn mt-4">Приключи пазаруването</button>
          </section>
        )}
        <button onClick={() => pickMode(false)} className="press mt-3 h-13 w-full rounded-[18px] bg-mist font-extrabold text-pine">Добави още продукти</button>
      </main>
    )

  return (
    <main className="page pt-0! [overflow-anchor:none]">
      <SearchBar><SearchField value={q} onChange={setQ} /></SearchBar>
      {searching ? (
        <p className="mx-1 truncate text-[15px] leading-5 text-soft">Към списък „{list?.name ?? 'Пазар'}“</p>
      ) : (
        <>
          <PazarTabs at="/pazar" />
          <div className="mx-1 mt-3 flex min-h-11 items-center justify-between gap-3">
            <h1 className="min-w-0 truncate">{list?.name ?? 'Пазар'}</h1>
            {list && <button aria-label="Промени списъка" onClick={() => setSheet('list')} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-mist text-pine"><Icon name="pencil" size={22} /></button>}
          </div>

          <div role="group" aria-label="Списъци" className="-mx-[18px] mt-3 flex gap-2 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
            {[{ id: null as string | null, name: 'Пазар' }, ...data.shopping_lists].map((l) => (
              <button key={l.id ?? 'main'} aria-pressed={l.id === listId} onClick={() => open(l.id)} className="press flex h-11 shrink-0 items-center gap-2 rounded-2xl bg-white px-4 text-[16px] font-extrabold whitespace-nowrap aria-pressed:bg-pine aria-pressed:text-white">
                {l.name}{left(l.id) > 0 && <span className="opacity-75">{left(l.id)}</span>}
              </button>
            ))}
            <button onClick={() => setSheet('new-list')} className="press h-11 shrink-0 rounded-2xl bg-mist px-4 text-[16px] font-extrabold whitespace-nowrap text-pine">+ Нов списък</button>
          </div>

          <h2 className="mx-1 mt-4 mb-2 text-[17px]!">Откъде ще пазаруваш?</h2>
          <Segmented label="Откъде ще пазаруваш" options={STORES} value={store} onPick={(next) => void pick(next)} />
          {items.length > 0 && <button onClick={() => setSheet('compare')} className="press mt-2 h-11 w-full rounded-2xl bg-mist text-[16px] font-extrabold text-pine">Сравни веригите</button>}

          {items.length > 0 ? (
            <Chosen title="Избрани" items={items}>
              <ByAisle items={items}>{(s) => <ChosenRow key={s.id} item={s} taken={s.in_cart} onOpen={() => setSheet(s)} onAmount={(n) => setAmount(s, n)} onUnit={(u) => void switchUnit(keyOfItem(s), s.name, u)} />}</ByAisle>
              <div className="p-2.5 pt-2"><button onClick={() => pickMode(true)} className="press flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-sun text-[17px] font-black"><Icon name="basket" size={22} />{inCart.length ? `Продължи пазаруването (${inCart.length} от ${items.length})` : 'Започни пазаруването'}</button></div>
            </Chosen>
          ) : (
            <p className="mx-1 mt-4 text-soft">Списъкът е празен. Избери от продуктите отдолу или напиши нещо в търсачката.</p>
          )}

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
