'use client'

import Link from 'next/link'
import { CarView } from '@/components/cars/CarView'
import { Plate } from '@/components/cars/Plate'
import { carDates, carUrl, km } from '@/lib/cars'
import { daysUntil, inDays } from '@/lib/dates'
import type { Car } from '@/lib/types'
import { useFirstPhoto, useVignette } from '@/lib/useCarChecks'

const SOON = 30

/** A car in the garage: its photo, what it is, and how long its papers last. */
export function CarCard({ car, ready }: { car: Car; ready: boolean }) {
  const { checking } = useVignette(car, ready)
  useFirstPhoto(car, ready)
  const about = [car.engine, car.power_hp && `${car.power_hp} к.с.`, car.km !== null && `${km(car.km)} км`].filter(Boolean).join(' · ') || car.info
  return (
    <Link href={carUrl(car.id)} className="press card block overflow-hidden">
      <span className="relative block h-[176px] overflow-hidden bg-pine">
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-9 bg-ink" />
        <CarView car={car} photoClass="inset-0 size-full" drawingClass="bottom-3 left-1/2 w-[260px] -translate-x-1/2" />
        {car.plate && <span className="absolute right-3 bottom-3"><Plate plate={car.plate} /></span>}
      </span>
      <span className="block px-4 pt-3">
        <span className="block truncate text-[22px] leading-7 font-black">{car.name}</span>
        {about && <span className="note block truncate">{about}</span>}
      </span>
      <span className="mt-3 flex divide-x-2 divide-line border-t-2 border-line py-2.5">
        {carDates(car).map(({ key, short, date }) => {
          const vignette = key === 'vignette_due'
          const left = date ? daysUntil(date) : null
          const none = vignette && car.vignette_found === false
          const tone = none || (left !== null && left < 0) ? 'text-coral-ink' : left === null ? 'text-soft' : left <= SOON ? 'text-honey-ink' : 'text-leaf-ink'
          return (
            <span key={key} className="min-w-0 flex-1 px-1 text-center">
              <span className="note block truncate">{short}</span>
              <span className={`block font-black ${tone}`}>{vignette && checking ? '…' : none ? 'няма' : date ? inDays(date) : 'без дата'}</span>
            </span>
          )
        })}
      </span>
    </Link>
  )
}
