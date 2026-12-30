'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { DraftRows } from '@/components/ai/DraftRows'
import { Icon } from '@/components/Icon'
import { HoldItem, Menu, MenuItem, MenuLine } from '@/components/Menu'
import { DropList } from '@/components/shopping/DropList'
import { ListSheet } from '@/components/shopping/ListSheet'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { CHAINS, CHAIN_IDS, type Chain } from '@/lib/catalog'
import { aiUrl, allLists, itemsOnList, listUrl, storeUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import type { ShoppingList } from '@/lib/types'
import { useBack } from '@/lib/useTrail'

const PLACES = [
  { at: '/pazar/recepti', title: 'Рецепти', icon: 'pot' },
  { at: '/pazar/ceni', title: 'Цени по дни', icon: 'trend' },
  { at: '/pazar/istoriya', title: 'История', icon: 'receipt' },
] as const
/** The list to add to from a page: its own, or the main one. */
const listOf = (at: string | null) => (at?.startsWith('/') ? null : at)

const StoreTile = ({ name, on, onClick, children }: { name: string; on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button aria-current={on || undefined} onClick={onClick} className={`press flex min-w-0 flex-col items-center gap-1 rounded-[20px] py-2 text-[15px] leading-[18px] font-extrabold ${on ? 'bg-mist' : ''}`}>{children}{name}</button>
)

type Props = { title: string; /** The page, or the id of the open list (null = the main one). */ at: string | null; /** The store whose products are open. */ store?: Chain; /** Where the arrow goes when the page was not opened from another one. */ back?: string }

/** The title and the one menu of the shopping part: the stores, the lists and the other pages. */
export function PazarHeader({ title, at, store, back: usual }: Props) {
  const back = useBack(usual)
  const { data } = useStore()
  const router = useRouter()
  const [sheet, setSheet] = useState<ShoppingList | 'new' | null>(null)
  const [drop, setDrop] = useState<{ id: string | null } | null>(null)
  const own = data.shopping_lists.find((l) => l.id === at)
  return (
    <header className="page-top flex items-center gap-2.5">
      {back && <button aria-label="Назад" onClick={back.go} className="press -mr-1.5 -ml-2.5 grid h-13 w-11 shrink-0 place-items-center"><Icon name="back" size={24} weight={2.8} /></button>}
      {store && <StoreLogo chain={store} size={46} />}
      <h1 className={`min-w-0 flex-1 truncate ${back ? 'text-[28px]!' : 'ml-1'}`}>{title}</h1>
      <Menu
        label="Меню на пазара"
        width="354px"
        className="press grid size-13 place-items-center rounded-[18px] bg-white text-pine aria-expanded:bg-pine aria-expanded:text-white"
        button={(open) => <Icon name={open ? 'close' : 'menu'} size={26} weight={2.8} />}
      >
        {(close) => {
          const go = (href: string) => () => {
            close()
            router.push(href)
          }
          const ask = (what: ShoppingList | 'new') => () => {
            close()
            setSheet(what)
          }
          return (
            <>
              <h2 className="mx-2 mt-1 mb-1.5 text-[18px]!">Чии продукти да видиш?</h2>
              <div className="grid grid-cols-3 gap-1">
                {CHAIN_IDS.map((chain) => <StoreTile key={chain} name={CHAINS[chain]} on={chain === store} onClick={go(storeUrl(listOf(at), chain))}><StoreLogo chain={chain} size={56} /></StoreTile>)}
                <StoreTile name="Всички" on={!store && at === listOf(at)} onClick={go(listUrl(listOf(at)))}><span className="grid size-14 place-items-center rounded-2xl bg-mist text-pine"><Icon name="basket" size={30} /></span></StoreTile>
              </div>
              <MenuLine />
              <MenuItem icon="mic" onClick={go(aiUrl(listOf(at)))}>Кажи на AI<span className="note block font-semibold">Какво да купим, с глас или писмено</span></MenuItem>
              <DraftRows onOpen={close} className="mx-1 mb-1" />
              <MenuLine />
              <div>
                {allLists(data).map((l) => {
                  const left = itemsOnList(data, l.id).filter((s) => !s.in_cart).length
                  return <HoldItem key={l.id ?? 'main'} onHold={() => setDrop(l)} icon="basket" on={!store && l.id === at} onClick={go(listUrl(l.id))} end={left > 0 && <span className="text-[16px] font-extrabold text-soft">{left}</span>}>{l.name}</HoldItem>
                })}
              </div>
              <MenuItem icon="plus" onClick={ask('new')}><span className="text-pine">Нов списък</span></MenuItem>
              {own && <MenuItem icon="pencil" onClick={ask(own)}><span className="text-pine">Промени този списък</span></MenuItem>}
              <MenuLine />
              {PLACES.map((p) => <MenuItem key={p.at} icon={p.icon} on={p.at === at} onClick={go(p.at)}>{p.title}</MenuItem>)}
            </>
          )
        }}
      </Menu>
      {drop && <DropList id={drop.id} onDropped={() => drop.id && drop.id === at && router.replace(listUrl(null))} onClose={() => setDrop(null)} />}
      {sheet && <ListSheet list={sheet === 'new' ? undefined : sheet} onOpen={(id) => router.push(listUrl(id))} onClose={() => setSheet(null)} />}
    </header>
  )
}
