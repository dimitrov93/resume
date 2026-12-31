'use client'

import { useState } from 'react'
import { ReminderRow, ReminderSheet } from '@/components/app/ReminderSheet'
import { CarSheet } from '@/components/cars/CarSheets'
import { Plate } from '@/components/cars/Plate'
import { ScanSheet } from '@/components/cars/ScanSheet'
import { Icon } from '@/components/Icon'
import { Field, Sheet, SheetForm, TwoLines } from '@/components/ui'
import { PAPERS, PAPERS_OF, TALON, type CarPapers } from '@/lib/carPaper'
import { CHECKS, SOON, carDates, leftWords, type Due } from '@/lib/cars'
import { daysUntil, isToday, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { useVignette } from '@/lib/useCarChecks'
import type { Car } from '@/lib/types'

/** What can be opened in a window: a date of the car, or its registration certificate. */
export type Paper = Due | 'vignette_due' | 'talon'
type Vignette = ReturnType<typeof useVignette>

/** Everything known about one paper of a car, opened from its card in the garage and from its own page. `onPick` goes to another paper. */
export function PaperWindow({ car, paper, vignette, onPick, onClose }: { car: Car; paper: Paper; vignette: Vignette; onPick: (paper: Paper) => void; onClose: () => void }) {
  const [scanning, setScanning] = useState(false)
  if (paper === 'talon') return <TalonSheet car={car} onClose={onClose} />
  // The vignette is found by the plate, so without one that is what is asked for.
  if (paper === 'vignette_due') return car.plate ? <VignetteSheet car={car} vignette={vignette} onClose={onClose} /> : <CarSheet car={car} onClose={onClose} />
  if (scanning) return <ScanSheet car={car} about={paper} onClose={() => setScanning(false)} />
  return <DueSheet key={paper} car={car} due={paper} onPick={onPick} onScan={() => setScanning(true)} onClose={onClose} />
}

/** Until when it is, in the colour of how soon that comes. */
function Until({ date, none, note }: { date: string | null; none: string; note?: string }) {
  const left = date ? daysUntil(date) : null
  const tone = left === null ? 'bg-mist' : left < 0 ? 'bg-coral-tint text-coral-ink' : left <= SOON ? 'bg-honey-tint text-honey-ink' : 'bg-leaf-tint text-leaf-ink'
  return (
    <div className={`mb-3 rounded-[20px] px-4 py-3.5 text-center ${tone}`}>
      <p className="text-[22px] leading-7 font-black">{date ? `${left! < 0 ? 'Важеше' : 'Важи'} до ${shortDate(date)}` : none}</p>
      {date && <p className="font-extrabold">{leftWords(date)}</p>}
      {note && <p className="note text-inherit">{note}</p>}
    </div>
  )
}

/** What was read from the papers; `rows` are the names to show with their keys. */
function Rows({ car, rows }: { car: Car; rows: [string, string][] }) {
  const known = rows.filter(([key]) => car.papers[key as keyof CarPapers])
  if (!known.length) return null
  return (
    <dl className="mb-3 rounded-[20px] bg-mist px-4 py-2">
      {known.map(([key, label]) => (
        <div key={key} className="flex min-h-10 items-center justify-between gap-4 py-1"><dt className="shrink-0">{label}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{car.papers[key as keyof CarPapers]}</dd></div>
      ))}
    </dl>
  )
}

const PlateLine = ({ car }: { car: Car }) => (car.plate ? <div className="mb-3 flex justify-center"><Plate plate={car.plate} /></div> : null)

/** An insurance or the inspection: its date, what was read from its papers and the official check, opened with the plate copied. */
function DueSheet({ car, due, onPick, onScan, onClose }: { car: Car; due: Due; onPick: (paper: Paper) => void; onScan: () => void; onClose: () => void }) {
  const { edit } = useStore()
  const [ringing, setRinging] = useState(false)
  const [writing, setWriting] = useState(!car[due])
  const [date, setDate] = useState(car[due] ?? '')
  const check = due === 'casco_due' ? null : CHECKS[due]
  const dates = carDates(car)
  const title = dates.find((d) => d.key === due)?.name ?? 'Каско'
  // The two insurances lead to each other: on the card in the garage there is a place for one.
  const other = due === 'inspection_due' ? undefined : dates.find((d) => d.key === (due === 'casco_due' ? 'insurance_due' : 'casco_due'))
  const of = { car, what: due, name: title, due: date || null }
  const ring = <ReminderRow of={of} onOpen={() => setRinging(true)} />
  return (
    <>
      <Sheet title={title} onClose={onClose}>
        <PlateLine car={car} />
        {!writing && <Until date={car[due]} none="Няма записана дата" />}
        <Rows car={car} rows={Object.entries(PAPERS_OF[due])} />
        {writing ? (
          <SheetForm save={() => edit('cars', car.id, { [due]: date || null })}>
            <Field label="Важи до" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            {ring}
          </SheetForm>
        ) : ring}
        <div className="mt-3 flex gap-2.5">
          <button onClick={onScan} className="soft-btn flex min-h-14 flex-1 items-center justify-center gap-2 px-2"><Icon name="camera" size={22} />Снимай</button>
          {!writing && <button onClick={() => setWriting(true)} className="soft-btn flex min-h-14 flex-1 items-center justify-center gap-2 px-2"><Icon name="pencil" size={22} />Смени датата</button>}
        </div>
        {other && (
          <button onClick={() => onPick(other.key)} className="press mt-3 flex min-h-14 w-full items-center gap-3 rounded-[20px] bg-mist px-4 py-2 text-left">
            <TwoLines title={other.name} note={other.date ? `до ${shortDate(other.date)}` : 'без дата'} />
            <Icon name="next" size={20} weight={2.6} className="shrink-0" />
          </button>
        )}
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
      {ringing && <ReminderSheet of={of} onClose={() => setRinging(false)} />}
    </>
  )
}

/** The vignette: what the official check said, when to be told, and asking again. */
function VignetteSheet({ car, vignette, onClose }: { car: Car; vignette: Vignette; onClose: () => void }) {
  const { vignette_due, vignette_found: found, vignette_checked_at: at } = car
  const until = found === false ? null : vignette_due
  const [ringing, setRinging] = useState(false)
  const of = { car, what: 'vignette_due' as const, name: 'Винетка', due: until }
  return (
    <>
      <Sheet title="Винетка" onClose={onClose}>
        <PlateLine car={car} />
        <Until date={until} none={found === false ? 'Няма валидна винетка' : 'Още не е проверена'} note={at ? `Проверена ${isToday(at) ? 'днес' : shortDate(at)}` : undefined} />
        <ReminderRow of={of} onOpen={() => setRinging(true)} />
        <button onClick={vignette.check} disabled={vignette.checking} className="soft-btn mt-3 h-14 w-full disabled:opacity-60">{vignette.checking ? 'Проверявам…' : 'Провери сега'}</button>
      </Sheet>
      {ringing && <ReminderSheet of={of} onClose={() => setRinging(false)} />}
    </>
  )
}

/** What was read from the registration certificate. */
function TalonSheet({ car, onClose }: { car: Car; onClose: () => void }) {
  return (
    <Sheet title="Талон" onClose={onClose}>
      <PlateLine car={car} />
      <Rows car={car} rows={TALON.map((key) => [key, PAPERS[key]])} />
    </Sheet>
  )
}
