'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { AddButton, Bar, Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { guessAisle } from '@/lib/guess'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { AISLES, type Aisle, type ShoppingItem } from '@/lib/types'

const TINT: Record<Aisle, string> = { produce: 'bg-coral-tint', fridge: 'bg-leaf-tint', pantry: 'bg-honey-tint', home: 'bg-sky-tint', other: 'bg-white' }
const STARTERS = ['Кафе', 'Яйца', 'Хляб', 'Прясно мляко', 'Вода']

function ItemSheet({ item, onClose }: { item?: ShoppingItem; onClose: () => void }) {
  const { add, edit, remove, say } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [qty, setQty] = useState(item?.qty ?? '')
  const [aisle, setAisle] = useState<Aisle | null>(item?.aisle ?? null)
  const shown = aisle ?? guessAisle(name)
  const save = async () => {
    const clean = name.trim()
    if (!clean) {
      say('Напиши какво да се купи.')
      return false
    }
    const row = { name: clean[0].toUpperCase() + clean.slice(1), qty: qty.trim(), aisle: shown }
    return item ? edit('shopping', item.id, row) : !!(await add('shopping', row))
  }
  return (
    <Sheet title={item ? 'Продукт' : 'Какво да купим?'} onClose={onClose}>
      <SheetForm save={save} remove={item && (() => remove('shopping', item.id))}>
        <Field label="Продукт" autoFocus={!item} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Колко" placeholder="например 2 броя" maxLength={60} value={qty} onChange={(e) => setQty(e.target.value)} />
        <Chips label="Къде в магазина" options={(Object.keys(AISLES) as Aisle[]).map((value) => ({ value, label: AISLES[value] }))} value={shown} onPick={setAisle} />
      </SheetForm>
    </Sheet>
  )
}

export default function ShoppingPage() {
  const { data, add, edit, reload, say } = useStore()
  const [sheet, setSheet] = useState<ShoppingItem | 'new' | null>(null)
  const [editing, setEditing] = useState(false)
  const items = data.shopping.filter((s) => !s.bought_at)
  const inCart = items.filter((s) => s.in_cart)

  const times = new Map<string, number>()
  data.shopping.forEach((s) => s.bought_at && times.set(s.name, (times.get(s.name) ?? 0) + 1))
  const usual = [...[...times].sort((a, b) => b[1] - a[1]).map(([name]) => name), ...STARTERS]
    .filter((name, i, all) => all.indexOf(name) === i && !items.some((s) => s.name === name))
    .slice(0, 8)

  const finish = async () => {
    const ids = inCart.map((s) => s.id)
    const setBought = (bought_at: string | null) => supabase.from('shopping').update({ bought_at }).in('id', ids)
    const { error } = await setBought(new Date().toISOString())
    await reload('shopping')
    if (error) return say('Не се записа. Провери връзката и опитай пак.')
    say('Купеното е прибрано.', () => void setBought(null).then(() => reload('shopping')))
  }

  return (
    <main className="page">
      <div className="mx-1 flex items-center justify-between">
        <h1>Пазар</h1>
        {items.length > 0 && (
          <button aria-pressed={editing} onClick={() => setEditing(!editing)} className="press h-11 rounded-2xl bg-mist px-4 text-[16px] font-extrabold text-pine aria-pressed:bg-pine aria-pressed:text-white">
            {editing ? 'Готово' : 'Промени'}
          </button>
        )}
      </div>
      {items.length > 0 ? (
        <div className="mx-1 mt-3 flex items-center gap-3">
          <Bar value={inCart.length / items.length} color="#1d9a70" />
          <span className="text-[15px] font-extrabold">{inCart.length} от {items.length}</span>
        </div>
      ) : (
        <p className="mx-1 mt-4 text-soft">Списъкът е празен. Добавете нещо с плюса или от бутоните долу.</p>
      )}

      {(Object.keys(AISLES) as Aisle[]).map((aisle) => {
        const group = items.filter((s) => s.aisle === aisle)
        if (!group.length) return null
        return (
          <section key={aisle}>
            <h2 className="mx-1 mt-5 mb-2">{AISLES[aisle]}</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {group.map((s) => (
                <button
                  key={s.id}
                  aria-pressed={editing ? undefined : s.in_cart}
                  aria-label={editing ? `Промени ${s.name}` : undefined}
                  onClick={() => (editing ? setSheet(s) : void edit('shopping', s.id, { in_cart: !s.in_cart }))}
                  className={`press flex min-h-[66px] items-center justify-between gap-2 rounded-[20px] px-3.5 py-2.5 text-left ${s.in_cart ? 'bg-line text-soft' : TINT[aisle]}`}
                >
                  <span className="min-w-0">
                    <span className={`block font-extrabold break-words ${s.in_cart ? 'line-through' : ''}`}>{s.name}</span>
                    {s.qty && <span className="block text-[15px] leading-5 break-words text-[#3f5651]">{s.qty}</span>}
                  </span>
                  {editing && <Icon name="pencil" size={20} className="shrink-0" />}
                </button>
              ))}
            </div>
          </section>
        )
      })}

      {inCart.length > 0 && !editing && (
        <button onClick={() => void finish()} className="press mt-5 h-14 w-full rounded-[20px] bg-pine text-[17px] font-extrabold text-white">Приключи пазаруването</button>
      )}

      {usual.length > 0 && (
        <section>
          <h2 className="mx-1 mt-6 mb-2">Пак ли свърши?</h2>
          <div className="flex flex-wrap gap-2.5">
            {usual.map((name) => (
              <button key={name} onClick={() => void add('shopping', { name, aisle: guessAisle(name) })} className="press h-[46px] rounded-full bg-mist px-4 text-[16px] font-extrabold text-pine">+ {name}</button>
            ))}
          </div>
        </section>
      )}
      <AddButton label="Нов продукт" onClick={() => setSheet('new')} />
      {sheet && <ItemSheet item={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
