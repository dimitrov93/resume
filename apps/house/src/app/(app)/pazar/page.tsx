'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Products, SearchBar, SearchField, ToList } from '@/components/Products'
import { Stepper } from '@/components/Stepper'
import { PriceField, UnitChips } from '@/components/UnitPrice'
import { Bar, Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { onlyIn } from '@/lib/catalog'
import { useStore } from '@/lib/store'
import { keyOfItem, useProductSettings } from '@/lib/useProductSettings'
import { UNITS, convert, costOf, readNumber, showAmount, showMoney, showNumber, totalOf, type Unit } from '@/lib/units'
import { AISLES, type Aisle, type ShoppingItem, type ShoppingList } from '@/lib/types'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function ItemSheet({ item, onClose }: { item: ShoppingItem; onClose: () => void }) {
  const { data, edit, remove, say } = useStore()
  const { learn } = useProductSettings()
  const [name, setName] = useState(item.name)
  const [qty, setQty] = useState(item.qty)
  const [amount, setAmount] = useState(showNumber(item.amount))
  const [unit, setUnit] = useState<Unit>(item.unit)
  const [price, setPrice] = useState(item.price === null ? '' : showNumber(item.price))
  const [aisle, setAisle] = useState<Aisle>(item.aisle)
  const [list, setList] = useState<string | null>(item.list_id)
  const save = async () => {
    const clean = name.trim()
    if (!clean) {
      say('Напиши какво да се купи.')
      return false
    }
    const much = readNumber(amount)
    const cost = price.trim() ? readNumber(price) : null
    if (much === null || (price.trim() && cost === null)) {
      say(much === null ? 'Провери количеството.' : 'Провери цената.')
      return false
    }
    if (!(await learn(item, unit, cost))) return false
    return edit('shopping', item.id, { amount: much, unit, price: cost, name: cap(clean), qty: qty.trim(), aisle, list_id: list })
  }
  const pickUnit = (next: Unit) => {
    setAmount(showNumber(convert(readNumber(amount) ?? UNITS[unit].first, unit, next)))
    // The price is for a piece, a kilogram or a litre, so it can't move from one to another.
    if (UNITS[next].per !== UNITS[unit].per) setPrice(item.price !== null && UNITS[next].per === UNITS[item.unit].per ? showNumber(item.price) : '')
    setUnit(next)
  }
  return (
    <Sheet title="Продукт" onClose={onClose}>
      <SheetForm save={save} remove={() => remove('shopping', item.id)}>
        <Field label="Продукт" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Количество" inputMode="decimal" maxLength={9} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <UnitChips value={unit} onPick={pickUnit} />
        <PriceField unit={unit} value={price} onChange={(e) => setPrice(e.target.value)} />
        <Field label="Бележка" placeholder="например по-зрели" maxLength={60} value={qty} onChange={(e) => setQty(e.target.value)} />
        <Chips label="Къде в магазина" options={(Object.keys(AISLES) as Aisle[]).map((value) => ({ value, label: AISLES[value] }))} value={aisle} onPick={setAisle} />
        {data.shopping_lists.length > 0 && (
          <Chips label="Списък" options={[{ value: null as string | null, label: 'Пазар' }, ...data.shopping_lists.map((l) => ({ value: l.id, label: l.name }))]} value={list} onPick={setList} />
        )}
      </SheetForm>
    </Sheet>
  )
}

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
  const [sheet, setSheet] = useState<ShoppingItem | 'list' | 'new-list' | null>(null)

  const [q, setQ] = useState('')
  const searching = !!q.trim()

  const catalog = useRef<HTMLDivElement>(null)
  const top = useRef<number | null>(null)
  const tapped = useRef(false)
  const [deep, setDeep] = useState(false)

  // The products are below the list, so adding one makes the list longer. Keep the product under the finger.
  useLayoutEffect(() => {
    const now = catalog.current?.offsetTop ?? null
    if (tapped.current && top.current !== null && now !== null && now !== top.current) window.scrollBy(0, now - top.current)
    top.current = now
  })
  useEffect(() => {
    const onScroll = () => setDeep(!!catalog.current && catalog.current.getBoundingClientRect().top < window.innerHeight * 0.35)
    const other = (e: PointerEvent) => { if (!catalog.current?.contains(e.target as Node)) tapped.current = false }
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerdown', other)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('pointerdown', other)
    }
  }, [])
  const toList = () => {
    tapped.current = false
    setQ('')
    window.scrollTo({ top: 0, behavior: searching ? 'instant' : 'smooth' })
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
  const total = totalOf(items)
  const shopping = items.length > 0 && (mode ?? inCart.length > 0)
  const pickMode = (next: boolean) => {
    tapped.current = false
    setMode(next)
    setQ('')
    window.scrollTo(0, 0)
  }
  const unknown = items.filter((s) => s.price === null).length

  const setAmount = (s: ShoppingItem, amount: number) => {
    if (amount) return editSoon('shopping', s.id, { amount })
    const row: Partial<ShoppingItem> = { ...s }
    delete row.id
    void remove('shopping', s.id)
    say(`Махнато: ${s.name}`, () => void add('shopping', row))
  }
  const finish = async () => {
    const ids = inCart.map((s) => s.id)
    setMode(null)
    window.scrollTo(0, 0)
    if (!(await editMany('shopping', ids, { bought_at: new Date().toISOString() }))) return
    say('Купеното е прибрано.', () => void editMany('shopping', ids, { bought_at: null }))
  }

  const store = (s: ShoppingItem) => {
    const only = onlyIn(s.chains)
    return only && <span className={s.in_cart ? '' : 'text-coral-ink'}> – {only}</span>
  }
  const byAisle = (rows: ShoppingItem[], show: (s: ShoppingItem) => React.ReactNode) =>
    (Object.keys(AISLES) as Aisle[]).map((aisle) => {
      const group = rows.filter((s) => s.aisle === aisle)
      return group.length > 0 && (
        <div key={aisle}>
          <h3 className="px-4 pt-3 text-[15px] leading-5 font-extrabold text-soft">{AISLES[aisle]}</h3>
          <ul>{group.map(show)}</ul>
        </div>
      )
    })

  /** At home: what and how much. */
  const planRow = (s: ShoppingItem) => {
    const cost = costOf(s)
    return (
      <li key={s.id} className="flex min-h-[60px] items-center gap-2 pr-2.5 pl-4">
        <button onClick={() => setSheet(s)} className="press min-h-14 min-w-0 flex-1 py-1.5 text-left">
          <span className={`block font-extrabold break-words ${s.in_cart ? 'text-soft line-through decoration-2' : ''}`}>{s.name}{store(s)}</span>
          <span className="flex items-center gap-1.5 text-[15px] leading-5 text-soft"><span className="min-w-0 break-words">{[s.qty, cost === null ? 'без цена' : showMoney(cost)].filter(Boolean).join(', ')}</span><Icon name="pencil" size={15} weight={2.6} className="shrink-0" /></span>
        </button>
        {s.in_cart ? <span className="px-2 text-[15px] font-extrabold text-leaf-ink">Взето</span> : <Stepper name={s.name} amount={s.amount} unit={s.unit} onChange={(n) => setAmount(s, n)} onUnit={(u) => void switchUnit(keyOfItem(s), s.name, u)} />}
      </li>
    )
  }
  /** In the store: one big target per product. */
  const shopRow = (s: ShoppingItem) => (
    <li key={s.id}>
      <button aria-pressed={s.in_cart} onClick={() => void edit('shopping', s.id, { in_cart: !s.in_cart })} className="press flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left">
        <span className={`grid size-8 shrink-0 place-items-center rounded-full border-[2.5px] ${s.in_cart ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge'}`}>{s.in_cart && <Icon name="check" size={20} weight={3.4} className="pop" />}</span>
        <span className={`min-w-0 flex-1 ${s.in_cart ? 'text-soft line-through decoration-2' : ''}`}>
          <span className="block text-[18px] leading-6 font-extrabold break-words">{s.name}{store(s)}</span>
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
        {total > 0 && <p className="mx-1 mt-1.5 flex justify-between gap-3 text-soft"><span>В количката {showMoney(totalOf(inCart))}</span><span>Общо около {showMoney(total)}</span></p>}

        {toBuy.length > 0 ? (
          <section aria-label="За купуване" className="mt-4 rounded-[24px] bg-white pb-1.5">{byAisle(toBuy, shopRow)}</section>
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
          <div className="mx-1 mt-1 flex min-h-11 items-center justify-between gap-3">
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

          {items.length > 0 ? (
            <section aria-label="Избрани продукти" className="mt-3 overflow-hidden rounded-[24px] border-[3px] border-pine bg-white">
              <div className="bg-pine px-4 pt-2 pb-3 text-white">
                <h2 className="flex items-baseline justify-between gap-3"><span>Избрани <span className="opacity-75">{items.length}</span></span><span className="text-[24px] leading-8 font-black tabular-nums">{total > 0 ? showMoney(total) : 'няма цени'}</span></h2>
                {unknown > 0 && <p className="text-[15px] leading-5 opacity-85">{unknown === 1 ? '1 продукт е без цена' : `${unknown} продукта са без цена`}. Докосни името, за да я добавиш.</p>}
              </div>
              {byAisle(items, planRow)}
              <div className="p-2.5 pt-2"><button onClick={() => pickMode(true)} className="press flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-sun text-[17px] font-black"><Icon name="basket" size={22} />{inCart.length ? `Продължи пазаруването (${inCart.length} от ${items.length})` : 'Започни пазаруването'}</button></div>
            </section>
          ) : (
            <p className="mx-1 mt-4 text-soft">Списъкът е празен. Избери от продуктите отдолу или напиши нещо в търсачката.</p>
          )}

          <h2 className="mx-1 mt-8 text-[24px]!">Продукти от магазините</h2>
        </>
      )}
      <div ref={catalog} onPointerDownCapture={() => { tapped.current = true }}>
        <Products key={listId} listId={listId} q={q} />
      </div>
      {(searching || deep) && <ToList count={items.length} total={total} onClick={toList} />}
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
