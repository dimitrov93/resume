'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useStore } from '@/lib/store'
import type { Item } from '@/lib/types'
import { scale, showAmount } from '@/lib/units'
import { useAddToList } from '@/lib/useAddToList'
import { Icon } from './Icon'
import { Chips, Sheet, SheetForm } from './ui'

const NEW = 'new'

/** Turns the products of a recipe or of an old shopping into a shopping list, without what is already at home. */
export function AddToList({ name, items, servings, onClose }: { name: string; items: Item[]; servings?: number; onClose: () => void }) {
  const { data, say } = useStore()
  const addToList = useAddToList()
  const router = useRouter()
  // A list with this name may still be there; do not make a second one.
  const same = name === 'Пазар' ? null : data.shopping_lists.find((l) => l.name === name.slice(0, 40))?.id
  const [list, setList] = useState<string | null>(same === undefined ? NEW : same)
  const [skipped, setSkipped] = useState<string[]>([])
  const [portions, setPortions] = useState(servings ?? 1)
  const factor = servings ? portions / servings : 1
  const scaled = items.map((i) => ({ ...i, amount: scale(i.amount, i.unit, factor) }))
  const wanted = scaled.filter((i) => !skipped.includes(i.id))

  const save = async () => {
    if (!wanted.length) {
      say('Избери поне един продукт.')
      return false
    }
    const id = await addToList(list === NEW ? { name: name.slice(0, 40) } : { id: list }, wanted, name)
    if (id === undefined) return false
    router.push(id ? `/pazar?list=${id}` : '/pazar')
    return true
  }
  return (
    <Sheet title="Към списък" onClose={onClose}>
      <SheetForm save={save} label={`Добави ${wanted.length} ${wanted.length === 1 ? 'продукт' : 'продукта'}`}>
        <Chips label="Списък" options={[...(same === undefined ? [{ value: NEW as string | null, label: `+ Нов: ${name}` }] : []), { value: null, label: 'Пазар' }, ...data.shopping_lists.map((l) => ({ value: l.id as string | null, label: l.name }))]} value={list} onPick={setList} />
        {servings && (
          <div className="flex items-center justify-between gap-3">
            <span className="font-extrabold">За колко порции</span>
            <span className="flex items-center rounded-2xl bg-pine text-white">
              <button type="button" aria-label="По-малко порции" disabled={portions <= 1} onClick={() => setPortions(portions - 1)} className="press grid size-11 place-items-center disabled:opacity-40"><Icon name="minus" size={20} weight={3} /></button>
              <span aria-live="polite" className="min-w-8 text-center font-black">{portions}</span>
              <button type="button" aria-label="Повече порции" disabled={portions >= 99} onClick={() => setPortions(portions + 1)} className="press grid size-11 place-items-center disabled:opacity-40"><Icon name="plus" size={20} weight={3} /></button>
            </span>
          </div>
        )}
        <div>
          <p className="mb-1 text-[15px] leading-5 text-soft">Махни отметката на това, което имаш вкъщи.</p>
          <ul>
            {scaled.map((i) => {
              const on = !skipped.includes(i.id)
              return (
                <li key={i.id}>
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => setSkipped(on ? [...skipped, i.id] : skipped.filter((id) => id !== i.id))} className="press flex min-h-12 w-full items-center gap-3 py-1 text-left">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-[10px] border-[2.5px] ${on ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge'}`}>{on && <Icon name="check" size={18} weight={3.4} />}</span>
                    <span className={`min-w-0 flex-1 font-extrabold break-words ${on ? '' : 'text-soft'}`}>{i.name}</span>
                    <span className="shrink-0 font-bold text-soft">{showAmount(i.amount, i.unit)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </SheetForm>
    </Sheet>
  )
}
