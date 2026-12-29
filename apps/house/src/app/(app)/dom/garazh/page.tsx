'use client'

import { useState } from 'react'
import { CarSheet, KmSheet, LogSheet } from '@/components/cars/CarSheets'
import { CarView } from '@/components/cars/CarView'
import { DueSheet } from '@/components/cars/DueSheet'
import { PhotoSheet } from '@/components/cars/PhotoSheet'
import { Plate } from '@/components/cars/Plate'
import { Icon } from '@/components/Icon'
import { BackLink, Bar, DueBadge, Segmented, TwoLines } from '@/components/ui'
import { CHECKS, OIL_SOON, carDates, km } from '@/lib/cars'
import { isToday, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { useFirstPhoto, useVignette } from '@/lib/useCarChecks'
import type { CarLog } from '@/lib/types'

export default function CarsPage() {
  const { data } = useStore()
  const [picked, setPicked] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'new' | 'edit' | 'km' | 'log' | 'photo' | keyof typeof CHECKS | CarLog | null>(null)
  const car = data.cars.find((c) => c.id === picked) ?? data.cars[0]
  const close = () => setSheet(null)
  const vignette = useVignette(car, sheet === null)
  useFirstPhoto(car)

  if (!car)
    return (
      <main className="page">
        <div className="flex items-center gap-3">
          <BackLink href="/dom" label="Към дома" />
          <h1>Гараж</h1>
        </div>
        <p className="my-4 text-soft">Още няма записана кола.</p>
        <button className="main-btn" onClick={() => setSheet('new')}>Добави кола</button>
        {sheet === 'new' && <CarSheet onClose={close} />}
      </main>
    )

  const oilLeft = car.km !== null && car.oil_due_km !== null ? car.oil_due_km - car.km : null
  const due = carDates(car).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))
  const log = data.car_log.filter((l) => l.car_id === car.id)

  const credit = car.photo && 'url' in car.photo ? car.photo : null

  return (
    <main className="mx-auto max-w-[520px] bg-white" style={{ minHeight: '100dvh', paddingBottom: 'calc(env(safe-area-inset-bottom) + 110px)' }}>
      <div className="relative h-[288px] overflow-hidden bg-pine text-white">
        <svg aria-hidden viewBox="0 0 390 288" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 206c70-36 130-26 200-12s130-6 190-26v120H0z" fill="#2f8270" />
          <path d="M0 246h390v42H0z" fill="#12302b" />
        </svg>
        <CarView car={car} photoClass="inset-0 size-full" drawingClass="top-[148px] left-1/2 w-[306px] -translate-x-1/2" />
        {/* Keeps the name readable on any photo. */}
        {car.photo && !('drawn' in car.photo) && <div aria-hidden className="absolute inset-x-0 top-0 h-[170px] bg-linear-to-b from-ink/90 via-ink/60 to-transparent" />}
        <div className="absolute left-[18px] right-[18px] flex items-start gap-3 text-ink" style={{ top: 'calc(env(safe-area-inset-top) + 22px)' }}>
          <BackLink href="/dom" label="Към дома" />
          <div className="min-w-0 flex-1 text-white">
            <h1 className="truncate">{car.name}</h1>
            <button onClick={() => setSheet('km')} className="h-11 font-extrabold underline decoration-2 underline-offset-4">{car.km === null ? 'Добави километри' : `${km(car.km)} км`}</button>
          </div>
          <button aria-label="Промени данните за колата" onClick={() => setSheet('edit')} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="pencil" /></button>
        </div>
        {credit && <a href={credit.page} target="_blank" rel="noreferrer" className="absolute bottom-7 left-0 max-w-[75%] truncate rounded-r-lg bg-ink/75 px-2.5 py-1 text-[12px] leading-4 text-white">Снимка: {credit.by || 'Wikimedia Commons'}</a>}
        <button aria-label="Смени снимката" onClick={() => setSheet('photo')} className="press absolute right-[18px] bottom-9 grid size-11 place-items-center rounded-[16px] bg-white text-pine"><Icon name="camera" size={22} /></button>
      </div>

      <div className="relative -mt-6 rounded-t-[28px] bg-white px-[18px] pt-4">
        {data.cars.length > 1 && <Segmented label="Коя кола" options={data.cars.map((c) => ({ value: c.id, label: c.name }))} value={car.id} onPick={setPicked} />}

        {(car.plate || car.engine || car.power_hp) && (
          <div className="mx-1 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {car.plate && <Plate plate={car.plate} />}
            <p className="text-[18px] font-black">{[car.engine, car.power_hp && `${car.power_hp} к.с.`].filter(Boolean).join(' · ')}</p>
          </div>
        )}
        {!(car.plate && car.power_hp) && (
          <button onClick={() => setSheet('edit')} className="press mt-4 flex w-full items-center gap-3 rounded-[22px] bg-mist p-3.5 text-left text-pine">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="camera" size={24} /></span>
            <TwoLines title="Снимай талона" note="Двигател, конски сили, номер и VIN се попълват сами." />
          </button>
        )}

        {oilLeft !== null ? (
          <div className="mx-1 mt-4">
            <p className="flex justify-between font-extrabold"><span>До смяна на маслото</span><span className={oilLeft < 0 ? 'text-late' : ''}>{oilLeft < 0 ? `${km(-oilLeft)} км закъснение` : `${km(oilLeft)} км`}</span></p>
            <div className="mt-2 flex"><Bar value={1 - oilLeft / car.oil_interval_km} late={oilLeft < OIL_SOON} /></div>
          </div>
        ) : (
          <p className="mx-1 mt-4 text-soft">Впишете километрите и следващата смяна на маслото, за да виждате колко остава.</p>
        )}

        <ul className="mx-1 mt-3">
          {due.map(({ key, name, date }) => {
            const official = key === 'vignette_due' && car.plate
            const missing = official && car.vignette_found === false
            const at = car.vignette_checked_at
            const note = official
              ? vignette.checking ? 'Проверявам…' : [date && shortDate(date), car.vignette_found !== null && at && `проверена ${isToday(at) ? 'днес' : shortDate(at)}`].filter(Boolean).join(', ')
              : date && shortDate(date)
            return (
              <li key={key}>
                <button onClick={() => (key !== 'vignette_due' ? setSheet(key) : official ? vignette.check() : setSheet('edit'))} disabled={vignette.checking && !!official} className="press flex min-h-14 w-full items-center justify-between gap-3 text-left">
                  <TwoLines title={name} note={note} />
                  {missing ? <span className="shrink-0 rounded-[13px] bg-coral-tint px-3 py-1.5 text-[15px] leading-5 font-extrabold text-coral-ink">няма</span>
                    : date ? <DueBadge date={date} soon={30} tint="bg-honey" />
                    : <span className="px-2 font-extrabold text-pine">{key !== 'vignette_due' || official ? 'Провери' : 'Добави номер'}</span>}
                </button>
              </li>
            )
          })}
        </ul>

        <h2 className="mx-1 mt-4 mb-1">За сервиза и магазина</h2>
        <dl className="mx-1">
          {[['Модел', car.info], ['VIN', car.vin], ['Гуми', car.tires], ['Масло', car.oil_spec], ['Другите гуми', car.spare_tires]].map(([k, v]) => (
            <div key={k} className="flex min-h-10 items-center justify-between gap-4"><dt className="shrink-0 text-soft">{k}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{v || 'не е вписано'}</dd></div>
          ))}
        </dl>

        <div className="mx-1 mt-4 flex items-center justify-between">
          <h2>Какво е правено</h2>
          <button onClick={() => setSheet('log')} className="soft-btn h-11 px-4 text-[16px]">+ Запиши</button>
        </div>
        {log.length ? (
          <ul className="mx-1">
            {log.map((l) => (
              <li key={l.id}>
                <button onClick={() => setSheet(l)} className="press flex min-h-12 w-full gap-3.5 py-2 text-left">
                  <span className="w-[84px] shrink-0 text-soft">{shortDate(l.happened_on)}</span>
                  <span className="min-w-0 font-bold break-words">{l.what}{l.km !== null && `, ${km(l.km)} км`}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mx-1 mt-1 text-soft">Ремонти, смени и грешки от OBDeleven се пазят тук.</p>
        )}
        <button onClick={() => setSheet('new')} className="mt-3 ml-1 h-11 font-extrabold text-pine">+ Нова кола</button>
      </div>
      {sheet === 'new' && <CarSheet onClose={close} />}
      {sheet === 'edit' && <CarSheet key={car.id} car={car} onClose={close} />}
      {sheet === 'km' && <KmSheet car={car} onClose={close} />}
      {sheet === 'photo' && <PhotoSheet car={car} onClose={close} />}
      {(sheet === 'insurance_due' || sheet === 'inspection_due') && <DueSheet car={car} due={sheet} title={due.find((d) => d.key === sheet)!.name} onClose={close} />}
      {sheet === 'log' && <LogSheet car={car} onClose={close} />}
      {sheet && typeof sheet === 'object' && <LogSheet car={car} entry={sheet} onClose={close} />}
    </main>
  )
}
