'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { ForTask } from '@/components/shopping/ForTask'
import { Stepper } from '@/components/shopping/Stepper'
import { SwipeRow } from '@/components/SwipeRow'
import { CHAINS, onlyIn, type Chain } from '@/lib/catalog'
import { isMixed } from '@/lib/items'
import { isAbout, sourceOf } from '@/lib/source'
import type { Item } from '@/lib/types'
import { costOf, showAmount, showMoney, type Unit } from '@/lib/units'

export const StoreName = ({ chains, store = null, faded = false }: { chains: string[]; /** The store it was picked from, for products sold everywhere. */ store?: Chain | null; faded?: boolean }) => {
  const only = onlyIn(chains) || (store && CHAINS[store])
  return only && <span className={faded ? '' : 'text-coral-ink'}> – {only}</span>
}

type Actions<T> = { onEdit: (item: T) => void; onAmount: (item: T, amount: number) => void; onUnit: (item: T, unit: Unit) => void }

/** The products of a list or a recipe. A tap on one opens its amount and price, a swipe to the left deletes it. */
export function ItemList<T extends Item>({ items, addHref, aiHref, ...actions }: { items: T[]; addHref: string; /** Adding by telling the AI. */ aiHref?: string } & Actions<T>) {
  const [open, setOpen] = useState<string | null>(null)
  const mixed = isMixed(items)
  return (
    <section aria-label="Продукти" className="card mt-3.5 overflow-hidden px-4 py-1">
      <div className="flex items-center gap-2">
        <Link href={addHref} className="press flex h-14 min-w-0 flex-1 items-center gap-2 text-[18px] font-black text-pine"><Icon name="plus" size={22} weight={3} />Добави продукт</Link>
        {aiHref && <Link href={aiHref} aria-label="Кажи на AI какво да добави" className="press -mr-1.5 flex h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-honey-tint pr-3.5 pl-2.5 font-extrabold text-honey-ink"><Icon name="mic" size={21} />AI</Link>}
      </div>
      <ul>{items.map((item) => <Row key={item.id} item={item} mixed={mixed} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} {...actions} />)}</ul>
    </section>
  )
}

function Row<T extends Item>({ item, mixed, open, onToggle, onEdit, onAmount, onUnit }: { item: T; mixed: boolean; open: boolean; onToggle: () => void } & Actions<T>) {
  const taken = 'in_cart' in item && !!item.in_cart
  const cost = costOf(item)
  const from = cost === null ? '' : sourceOf(item.price_from)
  const store = 'store' in item ? (item.store as Chain | null) : null
  const elsewhere = store && from.startsWith('от') && from !== `от ${CHAINS[store]}`
  return (
    <SwipeRow onDelete={() => onAmount(item, 0)}>
      <button aria-expanded={open} onClick={onToggle} className="press flex min-h-14 w-full items-center gap-3 py-1.5 text-left">
        <span className="min-w-0 flex-1">
          <span className={`block text-[18px] leading-6 font-extrabold break-words ${taken ? 'text-soft line-through decoration-2' : ''}`}>{item.name}<StoreName chains={item.chains} store={mixed ? store : null} faded={taken} /></span>
          {item.qty && <span className="note block break-words">{item.qty}</span>}
          <ForTask item={item.id} />
        </span>
        {!open && <span className="shrink-0 font-extrabold whitespace-nowrap text-soft">{showAmount(item.amount, item.unit)}</span>}
      </button>
      {open && (
        <div className="flex items-center justify-between gap-3 pb-3">
          <button aria-label={`Промени ${item.name}`} onClick={() => onEdit(item)} className="press flex min-h-11 min-w-0 items-center gap-1.5 text-left text-[15px] leading-5 text-soft">
            <span className="min-w-0 break-words">{cost === null ? 'Сложи цена' : `${isAbout(item.price_from) ? 'около ' : ''}${showMoney(cost)}`}{from && <span className={elsewhere ? 'text-coral-ink' : ''}> {from}</span>}</span>
            <Icon name="pencil" size={17} weight={2.6} className="shrink-0 text-pine" />
          </button>
          <Stepper name={item.name} amount={item.amount} unit={item.unit} onChange={(amount) => onAmount(item, amount)} onUnit={(unit) => onUnit(item, unit)} />
        </div>
      )}
    </SwipeRow>
  )
}
