'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Products, SearchBar, SearchField, TO_LIST, ToList } from '@/components/Products'
import { SavedStepper } from '@/components/Stepper'
import { AddButton, Bar, Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { onlyIn } from '@/lib/catalog'
import { guessAisle } from '@/lib/guess'
import { useStore } from '@/lib/store'
import { AISLES, type Aisle, type ShoppingItem, type ShoppingList } from '@/lib/types'

const STARTERS = ['Кафе', 'Яйца', 'Хляб', 'Прясно мляко', 'Вода']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function ItemSheet({ item, listId, onClose }: { item?: ShoppingItem; listId: string | null; onClose: () => void }) {
  const { data, add, edit, remove, say } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [qty, setQty] = useState(item?.qty ?? '')
  const [aisle, setAisle] = useState<Aisle | null>(item?.aisle ?? null)
  const [list, setList] = useState<string | null>(item ? item.list_id : listId)
  const shown = aisle ?? guessAisle(name)
  const save = async () => {
    const clean = name.trim()
    if (!clean) {
      say('Напиши какво да се купи.')
      return false
    }
    const row = { name: cap(clean), qty: qty.trim(), aisle: shown, list_id: list }
    return item ? edit('shopping', item.id, row) : !!(await add('shopping', row))
  }
  return (
    <Sheet title={item ? 'Продукт' : 'Напиши сам'} onClose={onClose}>
      <SheetForm save={save} remove={item && (() => remove('shopping', item.id))}>
        <Field label="Продукт" autoFocus={!item} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Бележка" placeholder="например 1 кг или зрели" maxLength={60} value={qty} onChange={(e) => setQty(e.target.value)} />
        <Chips label="Къде в магазина" options={(Object.keys(AISLES) as Aisle[]).map((value) => ({ value, label: AISLES[value] }))} value={shown} onPick={setAisle} />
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
  const { data, add, edit, editMany, remove, say } = useStore()
  const router = useRouter()
  const listParam = useSearchParams().get('list')
  const list = data.shopping_lists.find((l) => l.id === listParam)
  const listId = list?.id ?? null
  const [sheet, setSheet] = useState<ShoppingItem | 'new' | 'list' | 'new-list' | null>(null)

  const [q, setQ] = useState('')
  const searching = !!q.trim()

  const open = (id: string | null) => router.replace(id ? `/pazar?list=${id}` : '/pazar', { scroll: false })
  const left = (id: string | null) => data.shopping.filter((s) => !s.bought_at && !s.in_cart && s.list_id === id).length
  const items = data.shopping.filter((s) => !s.bought_at && s.list_id === listId)
  const toBuy = items.filter((s) => !s.in_cart)
  const inCart = items.filter((s) => s.in_cart)

  // What was bought most often, with the store and catalog link it had.
  const past = new Map<string, { n: number; item: ShoppingItem }>()
  data.shopping.forEach((s) => s.bought_at && past.set(s.name, { n: (past.get(s.name)?.n ?? 0) + 1, item: s }))
  const usual = [...[...past].sort((a, b) => b[1].n - a[1].n).map(([name]) => name), ...STARTERS]
    .filter((name, i, all) => all.indexOf(name) === i && !items.some((s) => s.name === name))
    .slice(0, 8)
  const addUsual = (name: string) => {
    const old = past.get(name)?.item
    void add('shopping', { name, list_id: listId, aisle: old?.aisle ?? guessAisle(name), product_key: old?.product_key ?? null, chains: old?.chains ?? [] })
  }

  const setCount = async (s: ShoppingItem, count: number) => {
    if (count) return edit('shopping', s.id, { count })
    const row: Partial<ShoppingItem> = { ...s }
    delete row.id
    const ok = await remove('shopping', s.id)
    if (ok) say(`Махнато: ${s.name}`, () => void add('shopping', row))
    return ok
  }
  const finish = async () => {
    const ids = inCart.map((s) => s.id)
    if (!(await editMany('shopping', ids, { bought_at: new Date().toISOString() }))) return
    say('Купеното е прибрано.', () => void editMany('shopping', ids, { bought_at: null }))
  }

  const row = (s: ShoppingItem) => {
    const only = onlyIn(s.chains)
    return (
      <li key={s.id} className="flex min-h-[60px] items-center gap-1">
        <button aria-label={`${s.in_cart ? 'Извади от количката' : 'В количката'}: ${s.name}`} aria-pressed={s.in_cart} onClick={() => void edit('shopping', s.id, { in_cart: !s.in_cart })} className="press grid size-12 shrink-0 place-items-center">
          <span className={`grid size-[30px] place-items-center rounded-[11px] border-[2.5px] ${s.in_cart ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge bg-white'}`}>
            {s.in_cart && <Icon name="check" size={20} weight={3.4} className="pop" />}
          </span>
        </button>
        <button onClick={() => setSheet(s)} className="press min-h-14 min-w-0 flex-1 py-1.5 pr-1 text-left">
          <span className={`block font-extrabold break-words ${s.in_cart ? 'text-soft line-through decoration-2' : ''}`}>{s.name}{only && <span className={s.in_cart ? '' : 'text-coral-ink'}> – {only}</span>}</span>
          {s.qty && <span className="block text-[15px] leading-5 break-words text-soft">{s.qty}</span>}
        </button>
        {s.in_cart ? <span className="px-3 font-black text-soft">{s.count}</span> : <SavedStepper name={s.name} count={s.count} save={(n) => setCount(s, n)} />}
      </li>
    )
  }

  return (
    <main className="page pt-0!">
      <SearchBar><SearchField value={q} onChange={setQ} /></SearchBar>
      {searching ? (
        <>
          <p className="mx-1 truncate text-[15px] leading-5 text-soft">Към списък „{list?.name ?? 'Пазар'}“</p>
          <Products key={listId} listId={listId} q={q} />
          <ToList><button onClick={() => { setQ(''); window.scrollTo(0, 0) }} className={TO_LIST}>Към списъка ({items.length})</button></ToList>
        </>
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

          <Link href={listId ? `/pazar/katalog?list=${listId}` : '/pazar/katalog'} className="press mt-3 flex min-h-[68px] items-center gap-3 rounded-[24px] bg-honey-tint px-4 py-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sun"><Icon name="basket" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-black">Избери от магазините</span>
              <span className="block text-[15px] leading-5 text-honey-ink">Kaufland, Lidl и Billa</span>
            </span>
            <Icon name="back" size={22} weight={2.6} className="rotate-180 text-honey-ink" />
          </Link>

          {items.length > 0 ? (
            <div className="mx-1 mt-4 flex items-center gap-3">
              <Bar value={inCart.length / items.length} color="#1d9a70" />
              <span className="text-[15px] font-extrabold">{inCart.length} от {items.length}</span>
            </div>
          ) : (
            <p className="mx-1 mt-4 text-soft">Списъкът е празен. Изберете от магазините или напишете нещо с плюса.</p>
          )}

          {(Object.keys(AISLES) as Aisle[]).map((aisle) => {
            const group = toBuy.filter((s) => s.aisle === aisle)
            if (!group.length) return null
            return (
              <section key={aisle}>
                <h2 className="mx-1 mt-5 mb-2">{AISLES[aisle]}</h2>
                <ul className="rounded-[24px] bg-white py-1 pr-2.5 pl-1.5">{group.map(row)}</ul>
              </section>
            )
          })}

          {inCart.length > 0 && (
            <section className="mt-5 rounded-[24px] border-2 border-line p-1.5">
              <h2 className="flex h-11 items-center gap-2 px-2 text-[17px]! text-leaf-ink"><Icon name="check" size={22} weight={3} />В количката</h2>
              <ul>{inCart.map(row)}</ul>
              <button onClick={() => void finish()} className="press mt-1.5 h-13 w-full rounded-[18px] bg-pine text-[17px] font-extrabold text-white">Приключи пазаруването</button>
            </section>
          )}

          {usual.length > 0 && (
            <section>
              <h2 className="mx-1 mt-6 mb-2">Пак ли свърши?</h2>
              <div className="flex flex-wrap gap-2.5">
                {usual.map((name) => {
                  const only = onlyIn(past.get(name)?.item.chains ?? [])
                  return <button key={name} onClick={() => addUsual(name)} className="press min-h-[46px] rounded-[23px] bg-mist px-4 py-2 text-left text-[16px] leading-5 font-extrabold text-pine">+ {name}{only && ` – ${only}`}</button>
                })}
              </div>
            </section>
          )}
          <AddButton label="Напиши продукт" onClick={() => setSheet('new')} />
        </>
      )}
      {sheet === 'new' && <ItemSheet listId={listId} onClose={() => setSheet(null)} />}
      {sheet === 'new-list' && <ListSheet onOpen={open} onClose={() => setSheet(null)} />}
      {sheet === 'list' && list && <ListSheet list={list} onOpen={open} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === 'object' && <ItemSheet item={sheet} listId={listId} onClose={() => setSheet(null)} />}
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
