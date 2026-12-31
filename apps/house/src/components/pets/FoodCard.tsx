'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { FOOD_LOOK } from '@/components/pets/care'
import { Field, Sheet, SheetForm, Tile, TwoLines } from '@/components/ui'
import { shortDate, todayIso } from '@/lib/dates'
import { dueTone, readKilos } from '@/lib/pets'
import { foodFacts, perKilo } from '@/lib/petFood'
import { useStore } from '@/lib/store'
import { cap, many } from '@/lib/text'
import type { Pet, PetFood } from '@/lib/types'
import { readMoney, showMoney, showNumber } from '@/lib/units'

const weight = (kg: number) => `${showNumber(kg)} кг`

/** One purchase. A long name takes two lines at most, except where `whole` shows all of it. */
export function FoodRow({ food, lasted, whole = false, onOpen }: { food: PetFood; /** For how many days it was enough. */ lasted?: number; whole?: boolean; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
      <Tile {...FOOD_LOOK} />
      <TwoLines
        title={<span className={whole ? '' : 'line-clamp-2'}>{food.name}</span>}
        note={[shortDate(food.bought_on), food.kg && weight(food.kg), lasted && `стигна за\u00a0${many(lasted, 'ден', 'дни').replace(' ', '\u00a0')}`].filter(Boolean).join(', ')}
      />
      {food.price != null && <b className="shrink-0 font-black tabular-nums">{showMoney(Number(food.price))}</b>}
    </button>
  )
}

/** The food of a pet: when the next one is needed, and the purchases, which scroll inside the card. */
export function FoodCard({ pet, onNew, onOpen, onAll }: { pet: Pet; onNew: () => void; onOpen: (id: string) => void; onAll: () => void }) {
  const rows = useStore().data.pet_food.filter((f) => f.pet_id === pet.id)
  const { ends, month, year } = foodFacts(rows)
  const facts = [
    ends && { label: dueTone(ends) === 'late' ? 'Свърши ли?' : 'Стига докъм', value: shortDate(ends), tint: dueTone(ends) === 'ok' ? 'bg-chip' : 'bg-honey-tint text-honey-ink' },
    month !== null && { label: 'На месец', value: `около ${showMoney(month)}`, tint: 'bg-chip' },
    month === null && year > 0 && rows.length > 1 && { label: 'За последната година', value: showMoney(year), tint: 'bg-chip' },
  ].filter((f) => !!f)
  return (
    <section className="card p-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2>Храна</h2>
        {rows.length > 0 && <button aria-haspopup="dialog" aria-label="Виж всички покупки на храна" onClick={onAll} className="press -my-1 -mr-1 flex h-11 shrink-0 items-center gap-1 pl-3 font-extrabold text-pine">Виж всички<Icon name="next" size={18} weight={3} /></button>}
      </div>
      {facts.length > 0 && (
        <dl className="mt-2 grid auto-cols-fr grid-flow-col gap-2.5">
          {facts.map((f) => <div key={f.label} className={`flex flex-col-reverse justify-end rounded-[18px] px-3.5 py-2.5 ${f.tint}`}><dd className="text-[18px] leading-6 font-black">{f.value}</dd><dt className="text-[14px] leading-[18px]">{f.label}</dt></div>)}
        </dl>
      )}
      {rows.length ? (
        <div className="food-list mt-2">
          <ul className="divide-y-2 divide-ground pb-7">
            {rows.map((f) => <li key={f.id}><FoodRow food={f} onOpen={() => onOpen(f.id)} /></li>)}
          </ul>
        </div>
      ) : (
        <p className="note mt-1">Записвай кога купуваш и колко струва. След втория път ще знаеш за колко време стига и колко излиза на месец.</p>
      )}
      <button onClick={onNew} className="soft-btn flex h-12 w-full items-center justify-center gap-2"><Icon name="plus" size={20} weight={3} />Добави храна</button>
    </section>
  )
}

/** A new purchase, filled in like the last one, or a change of an old one. */
export function FoodSheet({ pet, food, onClose }: { pet: Pet; food?: PetFood; onClose: () => void }) {
  const { data, add, edit, remove, say } = useStore()
  const from = food ?? data.pet_food.find((f) => f.pet_id === pet.id)
  const [name, setName] = useState(from?.name ?? '')
  const [on, setOn] = useState(food?.bought_on ?? todayIso())
  const [price, setPrice] = useState(from?.price != null ? Number(from.price).toFixed(2).replace('.', ',') : '')
  const [size, setSize] = useState(from?.kg ? showNumber(from.kg) : '')
  const cost = price.trim() ? readMoney(price) : null
  const kg = size.trim() ? readKilos(size) : null
  const each = perKilo(kg, cost)
  const save = async () => {
    if (!name.trim() || (price.trim() && cost === null) || (size.trim() && !kg)) {
      say(!name.trim() ? 'Напиши коя храна.' : price.trim() && cost === null ? 'Напиши цената с число, например 48,90.' : 'Напиши килограмите с число, например 12,5.')
      return false
    }
    const row = { name: cap(name.trim()), bought_on: on, price: cost, kg }
    if (food) return edit('pet_food', food.id, row)
    const id = await add('pet_food', { ...row, pet_id: pet.id })
    if (id) say('Записано.', () => void remove('pet_food', id))
    return !!id
  }
  const drop = async () => {
    if (!food || !(await remove('pet_food', food.id))) return false
    say('Покупката е изтрита.', () => void add('pet_food', food))
    return true
  }
  return (
    <Sheet title={food ? 'Купена храна' : 'Купих храна'} onClose={onClose}>
      <SheetForm save={save} remove={food && drop}>
        <Field label="Коя храна" placeholder="марка и вкус" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Кога" type="date" required max={todayIso()} value={on} onChange={(e) => setOn(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Колко струва, €" inputMode="decimal" placeholder="0,00" maxLength={9} value={price} onChange={(e) => setPrice(e.target.value)} />
          <Field label="Килограми" inputMode="decimal" placeholder="ако знаеш" maxLength={8} value={size} onChange={(e) => setSize(e.target.value)} />
        </div>
        {each !== null && <p className="note">Това е {showMoney(each)} за килограм.</p>}
      </SheetForm>
    </Sheet>
  )
}
