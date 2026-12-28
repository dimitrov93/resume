'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { STORES, type Chain } from '@/lib/catalog'
import { MAIN_LIST, allLists, listUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import type { Item } from '@/lib/types'
import { scale, showAmount } from '@/lib/units'
import { useAddToList } from '@/lib/useAddToList'
import { Icon } from '@/components/Icon'
import { Portions } from '@/components/shopping/Portions'
import { Chips, Sheet, SheetForm } from '@/components/ui'

const NEW = 'new'
const NAME_LENGTH = 40

/** Turns the products of a recipe or of an old shopping into a shopping list, without what is already at home. */
export function AddToList({ name, items, servings, onClose }: { name: string; items: Item[]; servings?: number; onClose: () => void }) {
  const { data, say } = useStore()
  const addToList = useAddToList()
  const router = useRouter()
  const shortName = name.slice(0, NAME_LENGTH)
  // A list with this name may still be there; do not make a second one.
  const same = name === MAIN_LIST ? null : data.shopping_lists.find((l) => l.name === shortName)?.id
  const [list, setList] = useState<string | null>(same === undefined ? NEW : same)
  const [skipped, setSkipped] = useState<string[]>([])
  const [portions, setPortions] = useState(servings ?? 1)
  const factor = servings ? portions / servings : 1
  const scaled = items.map((i) => ({ ...i, amount: scale(i.amount, i.unit, factor) }))
  const wanted = scaled.filter((i) => !skipped.includes(i.id))

  const [store, setStore] = useState<Chain | null>(null)
  const save = async () => {
    if (!wanted.length) {
      say('Избери поне един продукт.')
      return false
    }
    const id = await addToList(list === NEW ? { name: shortName, store } : { id: list }, wanted, name)
    if (id === undefined) return false
    router.push(listUrl(id))
    return true
  }
  return (
    <Sheet title="Към списък" onClose={onClose}>
      <SheetForm save={save} label={`Добави ${products(wanted.length)}`}>
        <Chips label="Списък" options={[...(same === undefined ? [{ value: NEW as string | null, label: `+ Нов: ${name}` }] : []), ...allLists(data).map((l) => ({ value: l.id, label: l.name }))]} value={list} onPick={setList} />
        {list === NEW && <div><p className="mb-2 font-extrabold">Откъде ще пазаруваш?</p><Chips label="Откъде ще пазаруваш" options={STORES} value={store} onPick={setStore} /></div>}
        {servings && (
          <div className="flex items-center justify-between gap-3">
            <span className="font-extrabold">За колко порции</span>
            <Portions value={portions} onChange={setPortions} />
          </div>
        )}
        <div>
          <p className="note mb-1">Махни отметката на това, което имаш вкъщи.</p>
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
