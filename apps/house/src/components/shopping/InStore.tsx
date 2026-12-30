'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { ForTask } from '@/components/shopping/ForTask'
import { StoreName } from '@/components/shopping/ItemList'
import { Bar, Sheet } from '@/components/ui'
import { isMixed } from '@/lib/items'
import { useStore } from '@/lib/store'
import { keysOf, products } from '@/lib/text'
import { AISLES, type ShoppingItem } from '@/lib/types'
import { aboutTotal, showAmount } from '@/lib/units'

/** One big target per product. */
const ShopRow = ({ item: s, mixed, onToggle }: { item: ShoppingItem; mixed: boolean; onToggle: (item: ShoppingItem) => void }) => (
  <li className="border-t-2 border-ground first:border-0">
    <button aria-pressed={s.in_cart} onClick={() => onToggle(s)} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
      <span className={`grid size-[34px] shrink-0 place-items-center rounded-full border-[2.5px] ${s.in_cart ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge'}`}>{s.in_cart && <Icon name="check" size={20} weight={3.4} className="pop" />}</span>
      <span className={`min-w-0 flex-1 ${s.in_cart ? 'text-soft line-through decoration-2' : ''}`}>
        <span className="block text-[19px] leading-6 font-extrabold break-words">{s.name}<StoreName chains={s.chains} store={mixed ? s.store : null} faded={s.in_cart} /></span>
        {s.qty && <span className="note block break-words">{s.qty}</span>}
        <ForTask item={s.id} />
      </span>
      <span className={`shrink-0 text-[17px] font-black whitespace-nowrap ${s.in_cart ? 'text-soft' : ''}`}>{showAmount(s.amount, s.unit)}</span>
    </button>
  </li>
)

/** The list while somebody is in the store. `onFinish`: whether to go on to the photo of the receipt. */
export function InStore({ items, onFinish, onBack }: { items: ShoppingItem[]; onFinish: (receipt: boolean) => void; onBack: () => void }) {
  const { edit } = useStore()
  const [finishing, setFinishing] = useState(false)
  const inCart = items.filter((s) => s.in_cart)
  const left = items.length - inCart.length
  return (
    <main className="page focused">
      <div className="flex items-center gap-3">
        <button aria-label="Към списъка" onClick={onBack} className="press grid size-13 shrink-0 place-items-center rounded-[18px] bg-white"><Icon name="back" size={22} weight={2.8} /></button>
        <h1 aria-live="polite" className="min-w-0 text-[26px]! leading-8!">{left ? `Още ${products(left)}` : 'Всичко е взето'}</h1>
      </div>
      <div className="mt-4 flex"><Bar value={inCart.length / items.length} /></div>
      {aboutTotal(inCart) && <p className="note mx-1 mt-1.5">В количката {aboutTotal(inCart)}</p>}
      {keysOf(AISLES).map((aisle) => {
        const group = items.filter((s) => s.aisle === aisle)
        return group.length > 0 && (
          <section key={aisle}>
            <h2 className="mx-1 mt-4 mb-2 text-[16px]! leading-5! font-extrabold! text-soft">{AISLES[aisle]}</h2>
            <ul className="card px-4 py-0.5">{group.map((s) => <ShopRow key={s.id} item={s} mixed={isMixed(items)} onToggle={() => void edit('shopping', s.id, { in_cart: !s.in_cart })} />)}</ul>
          </section>
        )
      })}
      <div className="foot"><button disabled={!inCart.length} onClick={() => setFinishing(true)} className="main-btn disabled:bg-line! disabled:text-soft disabled:opacity-100!">{inCart.length ? 'Приключи пазаруването' : 'Докосвай, каквото вземеш'}</button></div>
      {finishing && (
        <Sheet title="А касовата бележка?" onClose={() => setFinishing(false)}>
          <p className="mb-4 text-soft">Снимай я и в „История“ влиза точната сума.{left > 0 && ` Невзетото (${products(left)}) остава в списъка.`}</p>
          <button onClick={() => onFinish(true)} className="main-btn flex items-center justify-center gap-2.5"><Icon name="camera" />Снимай бележката</button>
          <button onClick={() => onFinish(false)} className="press mt-1.5 h-13 w-full font-extrabold text-pine">Приключи без бележка</button>
        </Sheet>
      )}
    </main>
  )
}
