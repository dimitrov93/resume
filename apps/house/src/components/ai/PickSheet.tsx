'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { Chips, Loading, Sheet, TwoLines } from '@/components/ui'
import { STORES, chainNames, isBasic, isEverywhere, priceNow, unitOf, type Chain, type Product } from '@/lib/catalog'
import { showPrice } from '@/lib/units'
import type { Pick } from '@/lib/useWishes'
import { plainProduct } from '@/lib/wish'

/** Another product for the same wish, or another store. */
export function PickSheet({ pick, onProduct, onStore, onRemove, onClose }: { pick: Pick; onProduct: (p: Product) => void; onStore: (store: Chain | null) => Promise<void>; onRemove: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const change = async (store: Chain | null) => {
    if (store === pick.store) return
    setBusy(true)
    await onStore(store)
    setBusy(false)
  }
  const noteOf = (p: Product) => {
    if (isBasic(p.key)) return p.key === plainProduct(pick.wish)?.key ? 'Без марка' : 'Както го каза'
    const price = priceNow(p)
    return [price !== null && showPrice(price, unitOf(p)), isEverywhere(p.chains) ? 'навсякъде' : chainNames(p.chains)].filter(Boolean).join(', ')
  }
  return (
    <Sheet title={pick.wish.name} onClose={onClose}>
      <Chips label="Магазин" options={STORES} value={pick.store} onPick={(s) => void change(s)} />
      {busy ? (
        <Loading className="mt-4 h-40 rounded-[20px] bg-ground" />
      ) : (
        <ul className="mt-4">
          {pick.options.map((p) => {
            const on = p.key === pick.product.key
            return (
              <li key={p.key}>
                <button aria-pressed={on} onClick={(e) => { onProduct(p); e.currentTarget.closest('dialog')?.close() }} className={`press flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left ${on ? 'bg-mist' : ''}`}>
                  {p.chains.length ? <StoreLogo chain={pick.store && p.chains.includes(pick.store) ? pick.store : p.chains[0]} size={36} /> : <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ground text-pine"><Icon name="basket" size={20} /></span>}
                  <TwoLines title={p.title} note={noteOf(p)} />
                  {on && <Icon name="check" size={22} weight={3} className="shrink-0 text-pine" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <button className="delete-btn mt-2" onClick={(e) => { onRemove(); e.currentTarget.closest('dialog')?.close() }}>Махни от списъка</button>
    </Sheet>
  )
}
