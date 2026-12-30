'use client'

import Link from 'next/link'
import { PetPicture } from '@/components/pets/PetPicture'
import { useStore } from '@/lib/store'

/** Opens the pets from "Дом", with the first two of them looking out of it. */
export function PetsTile() {
  const { pets } = useStore().data
  const shown = pets.length ? pets.slice(0, 2) : [{ id: 'none', kind: 'dog', coat: 'ginger' } as const]
  return (
    <Link href="/dom/lyubimtsi" className="press relative col-span-2 flex min-h-[104px] flex-col overflow-hidden rounded-[24px] bg-honey p-3.5">
      <span aria-hidden className="absolute right-2 -bottom-2 flex flex-row-reverse">{shown.map((p) => <PetPicture key={p.id} kind={p.kind} coat={p.coat} className="h-[102px]" />)}</span>
      <span className="relative text-[20px] leading-[26px] font-black">Любимци</span>
      <span className="relative max-w-[45%] truncate text-[15px] leading-5 text-honey-ink">{pets.length ? pets.map((p) => p.name).join(', ') : 'Добави любимец'}</span>
    </Link>
  )
}
