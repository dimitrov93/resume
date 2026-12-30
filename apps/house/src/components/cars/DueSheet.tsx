'use client'

import { useState } from 'react'
import { Plate } from '@/components/cars/Plate'
import { Field, Sheet, SheetForm } from '@/components/ui'
import { CHECKS } from '@/lib/cars'
import { useStore } from '@/lib/store'
import type { Car } from '@/lib/types'

/** Insurance or inspection: opens the official check with the plate copied, and saves the date it shows. */
export function DueSheet({ car, due, title, onScan, onClose }: { car: Car; due: keyof typeof CHECKS; title: string; onScan: () => void; onClose: () => void }) {
  const { edit } = useStore()
  const [date, setDate] = useState(car[due] ?? '')
  const { by, url } = CHECKS[due]
  return (
    <Sheet title={title} onClose={onClose}>
      {car.plate && <div className="mb-3 flex justify-center"><Plate plate={car.plate} /></div>}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        onClick={() => car.plate && void navigator.clipboard?.writeText(car.plate).catch(() => {})}
        className="soft-btn mb-2 grid h-12 w-full place-items-center"
      >
        Провери в {by}
      </a>
      <p className="note mb-4 text-center">{car.plate ? 'Номерът се копира сам: постави го там и препиши кода от картинката.' : 'Там се пише номерът на колата и кодът от картинката.'}</p>
      <button onClick={onScan} className="soft-btn mb-4 h-12 w-full">Снимай документа</button>
      <SheetForm save={() => edit('cars', car.id, { [due]: date || null })}>
        <Field label="Важи до" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </SheetForm>
    </Sheet>
  )
}
