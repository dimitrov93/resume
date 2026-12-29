'use client'

import Link from 'next/link'
import { CarPicture } from '@/components/cars/CarPicture'
import { CarView } from '@/components/cars/CarView'
import { useStore } from '@/lib/store'

/** Opens the garage from "Дом", with the first car parked in it. */
export function GarageTile() {
  const { cars } = useStore().data
  return (
    <Link href="/dom/garazh" className="press relative col-span-2 flex min-h-[104px] flex-col overflow-hidden rounded-[24px] bg-mist p-3.5 text-pine">
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-5 bg-ink" />
      {cars[0] ? <CarView car={cars[0]} photoClass="tile-photo inset-y-0 right-0 h-full w-[62%]" drawingClass="right-3 bottom-1.5 w-[190px]" /> : <CarPicture paint="red" className="right-3 bottom-1.5 w-[190px]" />}
      <span className="relative text-[20px] leading-[26px] font-black">Гараж</span>
      <span className="note relative max-w-[42%] truncate">{cars.length ? cars.map((c) => c.name).join(', ') : 'Добави кола'}</span>
    </Link>
  )
}
