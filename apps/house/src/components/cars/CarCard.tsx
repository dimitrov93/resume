'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { CarActions } from '@/components/cars/CarActions'
import { CarView } from '@/components/cars/CarView'
import { Plate } from '@/components/cars/Plate'
import { PaperWindow, type Paper } from '@/components/cars/PaperWindow'
import { SOON, carDates, carUrl, km } from '@/lib/cars'
import { daysUntil, inDays } from '@/lib/dates'
import type { Car } from '@/lib/types'
import { useVignette } from '@/lib/useCarChecks'
import { useHold } from '@/lib/useHold'

/** A car in the garage: its photo, what it is, and how long its papers last, each a button for what is known about it. Holding it (or its dots, for a mouse) shows what can be done with it. */
export function CarCard({ car, ready }: { car: Car; ready: boolean }) {
  const [menu, setMenu] = useState(false)
  const hold = useHold(() => setMenu(true))
  const [paper, setPaper] = useState<Paper | null>(null)
  const vignette = useVignette(car, ready && !menu && (paper === null || (paper === 'vignette_due' && !!car.plate)))
  const about = [car.engine, car.power_hp && `${car.power_hp} к.с.`, car.km !== null && `${km(car.km)} км`].filter(Boolean).join(' · ') || car.info
  return (
    <div className="relative">
      {/* The whole card gives in when the car is pressed, but not for the buttons under it. */}
      <div className="card overflow-hidden transition-transform duration-[220ms] ease-spring has-[a:active]:scale-[0.96]">
        <Link href={carUrl(car.id)} draggable={false} {...hold} className="block pb-3 select-none [-webkit-touch-callout:none]">
          <span className="relative block h-[176px] overflow-hidden bg-pine">
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-9 bg-ink" />
            <CarView car={car} photoClass="inset-0 size-full" drawingClass="bottom-3 left-1/2 w-[260px] -translate-x-1/2" />
            {car.plate && <span className="absolute top-[18px] left-4"><Plate plate={car.plate} /></span>}
          </span>
          <span className="block px-4 pt-3">
            <span className="block truncate text-[22px] leading-7 font-black">{car.name}</span>
            {about && <span className="note block truncate">{about}</span>}
          </span>
        </Link>
        <div className="flex divide-x-2 divide-line border-t-2 border-line">
          {/* There is room for the three that every car has. */}
          {carDates(car).filter((d) => d.key !== 'casco_due').map(({ key, short, date }) => {
            const isVignette = key === 'vignette_due'
            const left = date ? daysUntil(date) : null
            const none = isVignette && car.vignette_found === false
            const tone = none || (left !== null && left < 0) ? 'text-coral-ink' : left === null ? 'text-soft' : left <= SOON ? 'text-honey-ink' : 'text-leaf-ink'
            return (
              <button key={key} aria-haspopup="dialog" onClick={() => setPaper(key)} className="min-w-0 flex-1 px-1 py-2.5 text-center transition-colors active:bg-mist">
                <span className="note block truncate">{short}</span>
                <span className={`block font-black ${tone}`}>{isVignette && vignette.checking ? '…' : none ? 'няма' : date ? inDays(date) : 'без дата'}</span>
              </button>
            )
          })}
        </div>
      </div>
      <button aria-label={`Още за ${car.name}`} aria-haspopup="dialog" onClick={() => setMenu(true)} className="press absolute top-3 right-3 grid size-11 place-items-center rounded-2xl bg-white text-pine"><Icon name="dots" weight={3.4} /></button>
      {paper && <PaperWindow car={car} paper={paper} vignette={vignette} onPick={setPaper} onClose={() => setPaper(null)} />}
      {menu && <CarActions car={car} onClose={() => setMenu(false)} />}
    </div>
  )
}
