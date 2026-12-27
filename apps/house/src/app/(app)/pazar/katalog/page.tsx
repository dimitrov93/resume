'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Products, SearchBar, SearchField, TO_LIST, ToList } from '@/components/Products'
import { GROUPS } from '@/lib/catalog'
import { useStore } from '@/lib/store'

function Catalog() {
  const { data } = useStore()
  const listParam = useSearchParams().get('list')
  const list = data.shopping_lists.find((l) => l.id === listParam)
  const listId = list?.id ?? null
  const [groupId, setGroupId] = useState(GROUPS[0].id)
  const [q, setQ] = useState('')
  const onList = data.shopping.filter((s) => !s.bought_at && s.list_id === listId).length
  const back = listId ? `/pazar?list=${listId}` : '/pazar'

  return (
    <main className="page pt-0!">
      <SearchBar>
        <Link href={back} aria-label="Назад към списъка" className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></Link>
        <SearchField value={q} onChange={setQ} />
      </SearchBar>
      <h1 className="mx-1 mt-1 text-[28px]! leading-[34px]!">Продукти</h1>
      <p className="mx-1 truncate text-[15px] leading-5 text-soft">Към списък „{list?.name ?? 'Пазар'}“</p>
      <Products listId={listId} q={q} groupId={groupId}>
        {!q.trim() && (
          <div role="group" aria-label="Група" className="-mx-[18px] mt-3 flex gap-2 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
            {GROUPS.map((g) => (
              <button key={g.id} aria-pressed={g.id === groupId} onClick={(e) => { setGroupId(g.id); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }) }} className="press h-11 shrink-0 rounded-2xl bg-white px-4 text-[16px] font-extrabold whitespace-nowrap aria-pressed:bg-pine aria-pressed:text-white">
                {g.name}
              </button>
            ))}
          </div>
        )}
      </Products>
      <ToList><Link href={back} className={TO_LIST}>Към списъка ({onList})</Link></ToList>
    </main>
  )
}

export default function CatalogPage() {
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  )
}
