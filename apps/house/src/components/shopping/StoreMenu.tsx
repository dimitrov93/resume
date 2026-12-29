'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem, MenuLine } from '@/components/Menu'
import { Compare } from '@/components/shopping/Compare'
import { CHAINS, STORES, isSideStore, storesFor, type Chain } from '@/lib/catalog'
import { isToday } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import type { ShoppingItem } from '@/lib/types'
import { showMoney } from '@/lib/units'
import { useComparison } from '@/lib/useComparison'

type Props = { items: ShoppingItem[]; store: Chain | null; onPick: (store: Chain | null) => void }

/** The stores with what the list costs in each, asked for when the menu opens. */
function Stores({ items, store, onPick, onCompare }: Props & { onCompare: () => void }) {
  const last = useStore().data.price_updates[0]
  const router = useRouter()
  const { result, cheapest } = useComparison(items)
  const changes = last && isToday(last.created_at) ? last.changes.length : 0
  return (
    <>
      {STORES.map(({ value, label }) => {
        const found = result?.stores.find((s) => s.chain === value)
        // A drugstore is here only when it sells something from the list.
        if (value && isSideStore(value) && value !== store && !found?.known) return null
        const total = result?.shared ? (found?.total ?? null) : null
        return (
          <MenuItem key={label} on={value === store} onClick={() => onPick(value)} end={total !== null ? <span className="shrink-0 font-black tabular-nums">{showMoney(total)}</span> : value && isSideStore(value) && found && <span className="note shrink-0">{products(found.known)}</span>}>
            {label}{value && value === cheapest && <span className="block text-[14px] leading-4 text-leaf-ink">най-евтино</span>}
          </MenuItem>
        )
      })}
      <p className="note px-3 pt-1 pb-1.5">{!result ? 'Смятам колко излиза…' : !result.shared ? 'Няма общи продукти с цена, за да ги сравня.' : result.shared < items.length ? `Сумите са за ${products(result.shared)}, които ги има навсякъде.` : 'Сумите са за целия списък.'}</p>
      <MenuLine />
      <MenuItem onClick={onCompare} end={<Icon name="down" size={18} weight={2.8} className="-rotate-90 text-soft" />}>Сравни по продукти</MenuItem>
      <MenuItem onClick={() => router.push('/pazar/ceni')} end={changes > 0 ? <span className="rounded-full bg-leaf-tint px-2.5 text-[15px] text-leaf-ink">{changes}</span> : <Icon name="down" size={18} weight={2.8} className="-rotate-90 text-soft" />}>Цени по дни</MenuItem>
    </>
  )
}

/** The button of a menu for picking a store. */
const lookOf = (store: Chain | null, any = STORES[0].label) => {
  const name = store ? CHAINS[store] : any
  return {
    label: `Магазин: ${name}`,
    className: 'press flex h-12 max-w-full items-center gap-1.5 rounded-2xl bg-white pr-3 pl-4 text-[16px] font-extrabold',
    button: (open: boolean) => <><span className="truncate">{name}</span><Icon name="down" size={18} weight={3} className={`shrink-0 text-pine transition-transform ${open ? 'rotate-180' : ''}`} /></>,
  }
}

/** Whose products to show while adding. */
export const StorePicker = ({ groupId, store, onPick }: { /** Null = all groups. */ groupId: string | null } & Pick<Props, 'store' | 'onPick'>) => (
  <Menu width="240px" {...lookOf(store, 'Всички')}>
    {(close) => storesFor(groupId).map(({ value, label }) => <MenuItem key={label} on={value === store} onClick={() => { close(); onPick(value) }}>{label}</MenuItem>)}
  </Menu>
)

/** Where the list will be bought. */
export function StoreMenu({ items, store, onPick }: Props) {
  const [comparing, setComparing] = useState(false)
  return (
    <>
      <Menu up width="300px" {...lookOf(store)}>
        {(close) => <Stores items={items} store={store} onPick={(next) => { close(); onPick(next) }} onCompare={() => { close(); setComparing(true) }} />}
      </Menu>
      {comparing && <Compare items={items} store={store} onPick={onPick} onClose={() => setComparing(false)} />}
    </>
  )
}
