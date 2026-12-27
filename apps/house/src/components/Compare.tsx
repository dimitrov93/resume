'use client'

import { useEffect, useState } from 'react'
import { CHAINS, type Chain } from '@/lib/catalog'
import { compareStores, type Offered } from '@/lib/compare'
import { pricesByStore } from '@/lib/storePrice'
import type { ShoppingItem } from '@/lib/types'
import { showAmount, showMoney } from '@/lib/units'
import { keyOfItem } from '@/lib/useProductSettings'
import { Sheet } from './ui'

/** What the list costs in every store. */
export function Compare({ items, store, onPick, onClose }: { items: ShoppingItem[]; store: Chain | null; onPick: (store: Chain) => void; onClose: () => void }) {
  const [offered, setOffered] = useState<Offered[] | null>(null)
  // The list as it was when the page was opened; the sheet covers it.
  const [asked] = useState(items)
  useEffect(() => {
    let gone = false
    void Promise.all(asked.map(async ({ name, amount, unit, ...i }) => ({ name, amount, unit, prices: await pricesByStore(keyOfItem({ ...i, name, amount, unit }), name, unit) }))).then((all) => { if (!gone) setOffered(all) })
    return () => {
      gone = true
    }
  }, [asked])
  const result = offered && compareStores(offered)
  const cheapest = result && result.shared > 0 && result.stores[1].total !== null && result.stores[0].total! < result.stores[1].total ? result.stores[0].chain : null
  const same = result?.shared === asked.length ? 'Сборът е за всички продукти в списъка.' : result?.shared === 1 ? 'Сборът е само за продукта, който има цена във всичките.' : `Сборът е само за ${result?.shared} продукта, които имат цена във всичките.`
  return (
    <Sheet title="Къде е по-евтино" onClose={onClose}>
      {!result ? (
        <div role="status" aria-label="Зарежда се" className="h-56 rounded-[18px] bg-ground" />
      ) : (
        <>
          <p className="-mt-2 mb-3 text-[15px] leading-5 text-soft">{result.shared ? same : 'Няма продукт с цена в поне две вериги, затова не могат да се сравнят.'}</p>
          <ul className="grid gap-2">
            {result.stores.map(({ chain, known, total }) => (
              <li key={chain}>
                <button aria-pressed={chain === store} disabled={!known} onClick={(e) => { onPick(chain); e.currentTarget.closest('dialog')?.close() }} className={`press flex min-h-16 w-full items-center gap-3 rounded-[18px] px-4 py-2 text-left disabled:opacity-60 ${chain === cheapest ? 'bg-leaf-tint' : 'bg-ground'}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] leading-6 font-extrabold">{CHAINS[chain]}{chain === cheapest && <span className="text-leaf-ink"> – най-евтино</span>}</span>
                    <span className="block text-[15px] leading-5 text-soft">{known ? `цени за ${known} от ${asked.length}` : 'няма цени за тези продукти'}{chain === store && ', избрана'}</span>
                  </span>
                  {result.shared > 0 && total !== null && <span className="shrink-0 text-[20px] font-black tabular-nums">{showMoney(total)}</span>}
                </button>
              </li>
            ))}
          </ul>
          <h3 className="mt-5 mb-1 text-[17px] font-extrabold">По продукти</h3>
          <ul>
            {offered.map((i, n) => {
              const costs = result.costs[n]
              const low = Math.min(...Object.values(costs).filter((c) => c !== null))
              return (
                <li key={n} className="border-t-2 border-line py-2 first:border-0">
                  <span className="block font-extrabold break-words">{i.name} <span className="text-soft">{showAmount(i.amount, i.unit)}</span></span>
                  {Number.isFinite(low) ? (
                    <span className="grid grid-cols-3 gap-2 text-[15px] leading-5 text-soft">
                      {(Object.keys(CHAINS) as Chain[]).map((c) => <span key={c}>{CHAINS[c]}<b className={`block ${costs[c] === low ? 'text-leaf-ink' : 'text-ink'}`}>{costs[c] === null ? 'няма' : showMoney(costs[c])}</b></span>)}
                    </span>
                  ) : (
                    <span className="block text-[15px] leading-5 text-soft">Веригите не дават цена</span>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-[14px] leading-5 text-soft">За обикновените продукти е взета обичайната цена във веригата. Марката и размерът на опаковката може да са различни.</p>
        </>
      )}
    </Sheet>
  )
}
