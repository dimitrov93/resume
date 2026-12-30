'use client'

import { useState } from 'react'
import { CarSheet, KmSheet, LogSheet } from '@/components/cars/CarSheets'
import { CarView } from '@/components/cars/CarView'
import { DueSheet, VignetteSheet } from '@/components/cars/DueSheet'
import { FactsCard } from '@/components/cars/FactsCard'
import { PhotoSheet } from '@/components/cars/PhotoSheet'
import { Plate } from '@/components/cars/Plate'
import { ScanSheet } from '@/components/cars/ScanSheet'
import { VinCard } from '@/components/cars/VinCard'
import { Icon } from '@/components/Icon'
import { BackLink, Bar, DueBadge, TwoLines } from '@/components/ui'
import { PAPERS } from '@/lib/carPaper'
import { OIL_SOON, carDates, km, yearOf, type Due } from '@/lib/cars'
import { isToday, shortDate } from '@/lib/dates'
import { keysOf } from '@/lib/text'
import { useStore } from '@/lib/store'
import { useVignette } from '@/lib/useCarChecks'
import type { Car, CarLog } from '@/lib/types'

/** Everything about one car. */
export function CarDetails({ car }: { car: Car }) {
  const { data } = useStore()
  const [sheet, setSheet] = useState<'edit' | 'km' | 'log' | 'photo' | 'scan' | 'vignette' | Due | CarLog | null>(null)
  /** The date whose papers are photographed. */
  const [about, setAbout] = useState<Due>()
  const close = () => setSheet(null)
  const vignette = useVignette(car, sheet === null || sheet === 'vignette')

  const oilLeft = car.km !== null && car.oil_due_km !== null ? car.oil_due_km - car.km : null
  const due = carDates(car).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))
  const log = data.car_log.filter((l) => l.car_id === car.id)

  const facts = [
    { name: 'Двигател', value: car.engine },
    { name: 'Мощност', value: car.power_hp && `${car.power_hp} к.с.` },
    { name: 'Година', value: yearOf(car) },
  ].filter((f) => f.value)
  const service = [['Модел', car.info], ...(car.vin ? [] : [['VIN', '']]), ['Гуми', car.tires], ['Масло', car.oil_spec], ['Другите гуми', car.spare_tires]]
  const papers = keysOf(PAPERS).filter((k) => car.papers[k])
  const credit = car.photo && 'url' in car.photo ? car.photo : null

  return (
    <main className="mx-auto max-w-[520px]" style={{ minHeight: '100dvh', paddingBottom: 'calc(env(safe-area-inset-bottom) + 110px)' }}>
      <div className="relative h-[288px] overflow-hidden bg-pine text-white">
        <svg aria-hidden viewBox="0 0 390 288" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 206c70-36 130-26 200-12s130-6 190-26v120H0z" fill="#2f8270" />
          <path d="M0 246h390v42H0z" fill="#12302b" />
        </svg>
        <CarView car={car} photoClass="inset-0 size-full" drawingClass="top-[148px] left-1/2 w-[306px] -translate-x-1/2" />
        {/* Keeps the name readable on any photo. */}
        {car.photo && !('drawn' in car.photo) && <div aria-hidden className="absolute inset-x-0 top-0 h-[170px] bg-linear-to-b from-ink/90 via-ink/60 to-transparent" />}
        <div className="absolute left-[18px] right-[18px] flex items-start gap-3 text-ink" style={{ top: 'calc(env(safe-area-inset-top) + 22px)' }}>
          <BackLink href="/dom/garazh" label="Към гаража" />
          <div className="min-w-0 flex-1 text-white">
            <h1 className="truncate">{car.name}</h1>
            <button onClick={() => setSheet('km')} className="h-11 font-extrabold underline decoration-2 underline-offset-4">{car.km === null ? 'Добави километри' : `${km(car.km)} км`}</button>
          </div>
          <button aria-label="Промени данните за колата" onClick={() => setSheet('edit')} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="pencil" /></button>
        </div>
        {credit && <a href={credit.page} target="_blank" rel="noreferrer" className="absolute bottom-7 left-0 max-w-[75%] truncate rounded-r-lg bg-ink/75 px-2.5 py-1 text-[12px] leading-4 text-white">Снимка: {credit.by || 'Wikimedia Commons'}</a>}
        <button aria-label="Смени снимката" onClick={() => setSheet('photo')} className="press absolute right-[18px] bottom-9 grid size-11 place-items-center rounded-[16px] bg-white text-pine"><Icon name="camera" size={22} /></button>
      </div>

      <div className="relative -mt-6 grid gap-3 rounded-t-[28px] bg-ground px-[18px] pt-4">
        {car.plate && <div className="flex justify-center"><Plate plate={car.plate} /></div>}
        {facts.length > 1 && (
          <dl className="card flex divide-x-2 divide-line py-3.5">
            {facts.map((f) => (
              <div key={f.name} className="flex min-w-0 flex-1 flex-col-reverse px-2 text-center"><dt className="note">{f.name}</dt><dd className="text-[18px] leading-6 font-black break-words">{f.value}</dd></div>
            ))}
          </dl>
        )}
        <button onClick={() => { setAbout(undefined); setSheet('scan') }} className="press flex w-full items-center gap-3 rounded-[24px] bg-mist p-3.5 text-left text-pine">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="camera" size={24} /></span>
          <TwoLines title="Снимай документ" note="Талон, гражданска, каско или преглед. Данните се попълват сами." />
        </button>

        <ul className="card px-4 py-1.5">
          {due.map(({ key, name, date }) => {
            const official = key === 'vignette_due' && car.plate
            const missing = official && car.vignette_found === false
            const at = car.vignette_checked_at
            const note = official
              ? vignette.checking ? 'Проверявам…' : [date && shortDate(date), car.vignette_found !== null && at && `проверена ${isToday(at) ? 'днес' : shortDate(at)}`].filter(Boolean).join(', ')
              : date && shortDate(date)
            return (
              <li key={key}>
                <button onClick={() => (key !== 'vignette_due' ? setSheet(key) : official ? setSheet('vignette') : setSheet('edit'))} className="press flex min-h-14 w-full items-center justify-between gap-3 text-left">
                  <TwoLines title={name} note={note} />
                  {missing ? <span className="shrink-0 rounded-[13px] bg-coral-tint px-3 py-1.5 text-[15px] leading-5 font-extrabold text-coral-ink">няма</span>
                    : date ? <DueBadge date={date} soon={30} tint="bg-honey" />
                    : <span className="px-2 font-extrabold text-pine">{key !== 'vignette_due' || official ? 'Провери' : 'Добави номер'}</span>}
                </button>
              </li>
            )
          })}
        </ul>

        {oilLeft !== null ? (
          <div className="card p-4">
            <p className="flex justify-between font-extrabold"><span>До смяна на маслото</span><span className={oilLeft < 0 ? 'text-late' : ''}>{oilLeft < 0 ? `${km(-oilLeft)} км закъснение` : `${km(oilLeft)} км`}</span></p>
            <div className="mt-2 flex"><Bar value={1 - oilLeft / car.oil_interval_km} late={oilLeft < OIL_SOON} /></div>
          </div>
        ) : (
          <button onClick={() => setSheet('edit')} className="press card p-4 text-left">
            <span className="block font-extrabold">До смяна на маслото</span>
            <span className="note block">Впиши километрите и следващата смяна, за да виждаш колко остава.</span>
          </button>
        )}

        <section className="card p-4">
          <h2>За сервиза и магазина</h2>
          <dl>
            {service.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex min-h-10 items-center justify-between gap-4"><dt className="shrink-0 text-soft">{k}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{v}</dd></div>
            ))}
          </dl>
          {service.some(([, v]) => !v) && <button onClick={() => setSheet('edit')} className="mt-1 min-h-11 text-left font-extrabold text-pine">Допиши {service.filter(([, v]) => !v).map(([k]) => (k === 'VIN' ? k : k.toLowerCase())).join(', ')}</button>}
        </section>

        <section className="card p-4">
          <div className="flex items-center justify-between">
            <h2>Какво е правено</h2>
            <button onClick={() => setSheet('log')} className="soft-btn h-11 px-4 text-[16px]">+ Запиши</button>
          </div>
          {log.length ? (
            <ul>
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
            <p className="mt-1 text-soft">Ремонти, смени и грешки от OBDeleven се пазят тук.</p>
          )}
        </section>

        {papers.length > 0 && (
          <section className="card p-4">
            <h2>От документите</h2>
            <dl>
              {papers.map((k) => (
                <div key={k} className="flex min-h-10 items-center justify-between gap-4 py-1"><dt className="shrink-0 text-soft">{PAPERS[k]}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{car.papers[k]}</dd></div>
              ))}
            </dl>
          </section>
        )}

        <VinCard vin={car.vin} />

        <FactsCard key={car.id} car={car} ready={sheet === null} />
      </div>
      {sheet === 'edit' && <CarSheet key={car.id} car={car} onClose={close} />}
      {sheet === 'km' && <KmSheet car={car} onClose={close} />}
      {sheet === 'scan' && <ScanSheet car={car} about={about} onClose={(saved) => setSheet((saved && about) || null)} />}
      {sheet === 'vignette' && <VignetteSheet car={car} checking={vignette.checking} onCheck={vignette.check} onClose={close} />}
      {sheet === 'photo' && <PhotoSheet car={car} onClose={close} />}
      {(sheet === 'insurance_due' || sheet === 'inspection_due' || sheet === 'casco_due') && <DueSheet car={car} due={sheet} title={due.find((d) => d.key === sheet)?.name ?? 'Каско'} onScan={() => { setAbout(sheet); setSheet('scan') }} onClose={close} />}
      {sheet === 'log' && <LogSheet car={car} onClose={close} />}
      {sheet && typeof sheet === 'object' && <LogSheet car={car} entry={sheet} onClose={close} />}
    </main>
  )
}
