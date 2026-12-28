'use client'

import { Icon } from '@/components/Icon'
import { ByAisle, StoreName } from '@/components/shopping/Chosen'
import { Bar } from '@/components/ui'
import { useStore } from '@/lib/store'
import type { ShoppingItem } from '@/lib/types'
import { aboutTotal, showAmount } from '@/lib/units'

/** One big target per product. */
const ShopRow = ({ item: s, onToggle }: { item: ShoppingItem; onToggle: (item: ShoppingItem) => void }) => (
  <li>
    <button aria-pressed={s.in_cart} onClick={() => onToggle(s)} className="press flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left">
      <span className={`grid size-8 shrink-0 place-items-center rounded-full border-[2.5px] ${s.in_cart ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge'}`}>{s.in_cart && <Icon name="check" size={20} weight={3.4} className="pop" />}</span>
      <span className={`min-w-0 flex-1 ${s.in_cart ? 'text-soft line-through decoration-2' : ''}`}>
        <span className="block text-[18px] leading-6 font-extrabold break-words">{s.name}<StoreName chains={s.chains} faded={s.in_cart} /></span>
        {s.qty && <span className="note block break-words">{s.qty}</span>}
      </span>
      <span className={`shrink-0 text-[17px] font-black whitespace-nowrap ${s.in_cart ? 'text-soft' : ''}`}>{showAmount(s.amount, s.unit)}</span>
    </button>
  </li>
)

/** The list while somebody is in the store: what is still to be taken and what is already in the cart. */
export function InStore({ name, items, onFinish, onBack }: { name: string; items: ShoppingItem[]; onFinish: () => void; onBack: () => void }) {
  const { edit } = useStore()
  const toBuy = items.filter((s) => !s.in_cart)
  const inCart = items.filter((s) => s.in_cart)
  const row = (s: ShoppingItem) => <ShopRow key={s.id} item={s} onToggle={() => void edit('shopping', s.id, { in_cart: !s.in_cart })} />
  return (
    <main className="page">
      <p className="note mx-1 font-bold">Пазаруване</p>
      <h1 className="mx-1 truncate">{name}</h1>
      <div className="mx-1 mt-3 flex items-center gap-3">
        <Bar value={inCart.length / items.length} />
        <span className="font-extrabold">{inCart.length} от {items.length}</span>
      </div>
      {aboutTotal(items) && <p className="mx-1 mt-1.5 flex justify-between gap-3 text-soft"><span>{aboutTotal(inCart) && `В количката ${aboutTotal(inCart)}`}</span><span>Общо {aboutTotal(items)}</span></p>}

      {toBuy.length > 0 ? (
        <section aria-label="За купуване" className="card mt-4 pb-1.5"><ByAisle items={toBuy}>{row}</ByAisle></section>
      ) : (
        <p className="mt-4 rounded-[24px] bg-leaf-tint p-4 text-[18px] font-extrabold text-leaf-ink">Всичко е взето.</p>
      )}
      {inCart.length > 0 && (
        <section>
          <h2 className="mx-1 mt-5 mb-2">Взети</h2>
          <ul className="rounded-[24px] border-2 border-line py-1">{inCart.map(row)}</ul>
          <button onClick={onFinish} className="main-btn mt-4">Приключи пазаруването</button>
        </section>
      )}
      <button onClick={onBack} className="soft-btn mt-3 h-13 w-full rounded-[18px]">Добави още продукти</button>
    </main>
  )
}
