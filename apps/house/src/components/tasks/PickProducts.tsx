'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Browse } from '@/components/shopping/Browse'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { StorePicker } from '@/components/shopping/StoreMenu'
import { Sheet, TwoLines } from '@/components/ui'
import type { ChangeRows } from '@/components/tasks/RowsEditor'
import { CHAINS, type Chain } from '@/lib/catalog'
import { openItems } from '@/lib/items'
import { useStore } from '@/lib/store'
import { hasProduct, logoOf, productRow, type DraftRow } from '@/lib/taskRows'
import { products } from '@/lib/text'
import { showAmount } from '@/lib/units'

/** Products for the rows of a list: what already waits in Пазар, and everything the stores have. */
export function PickProducts({ rows, onRows, onClose }: { rows: DraftRow[]; onRows: ChangeRows; onClose: () => void }) {
  const { data } = useStore()
  const [store, setStore] = useState<Chain | null>(null)
  const waiting = openItems(data).filter((s) => !s.in_cart && (!store || logoOf(s) === store))
  const chosen = rows.filter((r) => r.product).length
  return (
    <Sheet tall title="От Пазар" onClose={onClose} end={<StorePicker groupId={null} store={store} onPick={setStore} />}>
      {waiting.length > 0 && (
        <section className="mb-5">
          <h3 className="mx-1 mb-2 text-[20px] leading-[26px] font-black">Вече за купуване</h3>
          <ul className="card divide-y-2 divide-ground py-0.5 pr-2.5 pl-4">
            {waiting.map((s) => {
              const on = hasProduct(rows, s)
              const chain = logoOf(s)
              return (
                <li key={s.id}>
                  <button aria-pressed={on} onClick={() => onRows((old) => (on ? old.filter((r) => !r.product || !hasProduct([r], s)) : [...old, productRow(s, s)]))} className="press flex min-h-[60px] w-full items-center gap-3 py-1.5 text-left">
                    {chain && <StoreLogo chain={chain} size={30} />}
                    <TwoLines title={s.name} note={[chain && CHAINS[chain], showAmount(s.amount, s.unit)].filter(Boolean).join(', ')} />
                    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${on ? 'bg-pine text-white' : 'bg-mist text-pine'}`}><Icon key={String(on)} name={on ? 'check' : 'plus'} size={22} weight={3} className={on ? 'pop' : ''} /></span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <Browse key={store ?? 'all'} target={{ rows, onRows, store }} />
      <div className="sticky bottom-0 z-20 -mx-[18px] bg-ground px-[18px] pt-2.5 pb-[calc(env(safe-area-inset-bottom)+14px)]">
        <button onClick={(e) => e.currentTarget.closest('dialog')?.close()} className="main-btn">{chosen ? `Готово, ${products(chosen)}` : 'Готово'}</button>
      </div>
    </Sheet>
  )
}
