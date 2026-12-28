'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem, MenuLine } from '@/components/Menu'
import { ListSheet } from '@/components/shopping/ListSheet'
import { allLists, itemsOnList, listUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import type { ShoppingList } from '@/lib/types'

const PLACES = [
  { at: '/pazar/recepti', title: 'Рецепти', icon: 'pot' },
  { at: '/pazar/istoriya', title: 'История', icon: 'receipt' },
] as const

/** The title and the one menu of the shopping part. `at` is the page, or the id of the open list (null = the main one). */
export function PazarHeader({ title, at }: { title: string; at: string | null }) {
  const { data } = useStore()
  const router = useRouter()
  const [sheet, setSheet] = useState<ShoppingList | 'new' | null>(null)
  const own = data.shopping_lists.find((l) => l.id === at)
  return (
    <header className="flex h-13 items-center justify-between gap-3">
      <h1 className="mx-1 min-w-0 truncate">{title}</h1>
      <Menu
        label="Меню на пазара"
        width="280px"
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
              <div className="max-h-[40dvh] overflow-y-auto">
                {allLists(data).map((l) => {
                  const left = itemsOnList(data, l.id).filter((s) => !s.in_cart).length
                  return <MenuItem key={l.id ?? 'main'} icon="basket" on={l.id === at} onClick={go(listUrl(l.id))} end={left > 0 && <span className="text-[16px] font-extrabold text-soft">{left}</span>}>{l.name}</MenuItem>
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
      {sheet && <ListSheet list={sheet === 'new' ? undefined : sheet} onOpen={(id) => router.push(listUrl(id))} onClose={() => setSheet(null)} />}
    </header>
  )
}
