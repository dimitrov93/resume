'use client'

import Link from 'next/link'
import { KidPicture } from '@/components/kids/KidPicture'
import { Tile, TwoLines } from '@/components/ui'
import { useStore } from '@/lib/store'

/** Opens the children from "Дом". Until there is one it is only a quiet line, so that it does not ask for anything. */
export function KidsTile() {
  const { kids } = useStore().data
  if (!kids.length)
    return (
      <Link href="/dom/detsa" className="press col-span-2 flex min-h-[68px] items-center gap-3 rounded-[24px] bg-white px-3.5 py-2">
        <Tile icon="person" tint="bg-sky-tint text-sky-ink" />
        <TwoLines title="Деца" note="Програма, лекар, ваксини, спомени" />
      </Link>
    )
  return (
    <Link href="/dom/detsa" className="press relative col-span-2 flex min-h-[104px] flex-col overflow-hidden rounded-[24px] bg-[#b9d8ee] p-3.5">
      <span aria-hidden className="absolute right-2 -bottom-2 flex flex-row-reverse">{kids.slice(0, 2).map((k) => <KidPicture key={k.id} kid={k} className="h-[104px]" />)}</span>
      <span className="relative text-[20px] leading-[26px] font-black">Деца</span>
      <span className="relative max-w-[42%] truncate text-[15px] leading-5 text-sky-ink">{kids.map((k) => k.name).join(', ')}</span>
    </Link>
  )
}
