'use client'

import { useState } from 'react'
import { Plate } from '@/components/cars/Plate'
import { Icon } from '@/components/Icon'
import { Field, Sheet, SheetForm } from '@/components/ui'
import { PAPERS_OF, type CarPapers } from '@/lib/carPaper'
import { CHECKS, type Due } from '@/lib/cars'
import { useStore } from '@/lib/store'
import type { Car } from '@/lib/types'

/** An insurance or the inspection: what was read from its papers, its date and the official check, opened with the plate copied. */
export function DueSheet({ car, due, title, onScan, onClose }: { car: Car; due: Due; title: string; onScan: () => void; onClose: () => void }) {
  const { edit } = useStore()
  const [date, setDate] = useState(car[due] ?? '')
  const check = due === 'casco_due' ? null : CHECKS[due]
  const papers = Object.entries(PAPERS_OF[due]).map(([key, label]) => [label, car.papers[key as keyof CarPapers]]).filter(([, value]) => value)
  return (
    <Sheet title={title} onClose={onClose}>
      {car.plate && <div className="mb-3 flex justify-center"><Plate plate={car.plate} /></div>}
      {papers.length > 0 && (
        <dl className="mb-4 rounded-[20px] bg-mist px-4 py-2">
          {papers.map(([label, value]) => (
            <div key={label} className="flex min-h-10 items-center justify-between gap-4 py-1"><dt className="shrink-0">{label}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{value}</dd></div>
          ))}
        </dl>
      )}
      <SheetForm save={() => edit('cars', car.id, { [due]: date || null })}>
        <Field label="Важи до" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </SheetForm>
      <button onClick={onScan} className="soft-btn mt-3 flex h-14 w-full items-center justify-center gap-2.5"><Icon name="camera" size={24} />Снимай документа</button>
      {check && (
        <>
          <a
            href={check.url}
            target="_blank"
            rel="noreferrer"
            onClick={() => car.plate && void navigator.clipboard?.writeText(car.plate).catch(() => {})}
            className="mt-2 grid min-h-11 place-items-center font-extrabold text-pine underline decoration-2 underline-offset-4"
          >
            Провери в {check.by}
          </a>
          <p className="note text-center">{car.plate ? 'Номерът се копира сам: постави го там и препиши кода от картинката.' : 'Там се пише номерът на колата и кодът от картинката.'}</p>
        </>
      )}
    </Sheet>
  )
}
