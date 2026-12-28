'use client'

import { useState } from 'react'
import { CarPicture } from '@/components/cars/CarPicture'
import { CarSheet, KmSheet, LogSheet } from '@/components/cars/CarSheets'
import { Icon } from '@/components/Icon'
import { BackLink, Bar, DueBadge, Segmented, TwoLines } from '@/components/ui'
import { OIL_SOON, carDates, km } from '@/lib/cars'
import { shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { CarLog } from '@/lib/types'

export default function CarsPage() {
  const { data } = useStore()
  const [picked, setPicked] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'new' | 'edit' | 'km' | 'log' | CarLog | null>(null)
  const car = data.cars.find((c) => c.id === picked) ?? data.cars[0]
  const close = () => setSheet(null)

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

  return (
    <main className="mx-auto max-w-[520px] bg-white" style={{ minHeight: '100dvh', paddingBottom: 'calc(env(safe-area-inset-bottom) + 110px)' }}>
      <div className="relative h-[288px] overflow-hidden bg-pine text-white">
        <svg aria-hidden viewBox="0 0 390 288" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 206c70-36 130-26 200-12s130-6 190-26v120H0z" fill="#2f8270" />
          <path d="M0 246h390v42H0z" fill="#12302b" />
        </svg>
        <div className="absolute left-[18px] right-[18px] flex items-start gap-3 text-ink" style={{ top: 'calc(env(safe-area-inset-top) + 22px)' }}>
          <BackLink href="/dom" label="Към дома" />
          <div className="min-w-0 flex-1 text-white">
            <h1 className="truncate">{car.name}</h1>
            <button onClick={() => setSheet('km')} className="h-11 font-extrabold underline decoration-2 underline-offset-4">{car.km === null ? 'Добави километри' : `${km(car.km)} км`}</button>
          </div>
          <button aria-label="Промени данните за колата" onClick={() => setSheet('edit')} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="pencil" /></button>
        </div>
        <CarPicture key={car.id} paint={car.paint} className="top-[148px] left-1/2 w-[306px] -translate-x-1/2" />
      </div>

      <div className="relative -mt-6 rounded-t-[28px] bg-white px-[18px] pt-4">
        {data.cars.length > 1 && <Segmented label="Коя кола" options={data.cars.map((c) => ({ value: c.id, label: c.name }))} value={car.id} onPick={setPicked} />}

        {oilLeft !== null ? (
          <div className="mx-1 mt-4">
            <p className="flex justify-between font-extrabold"><span>До смяна на маслото</span><span className={oilLeft < 0 ? 'text-late' : ''}>{oilLeft < 0 ? `${km(-oilLeft)} км закъснение` : `${km(oilLeft)} км`}</span></p>
            <div className="mt-2 flex"><Bar value={1 - oilLeft / car.oil_interval_km} late={oilLeft < OIL_SOON} /></div>
          </div>
        ) : (
          <p className="mx-1 mt-4 text-soft">Впишете километрите и следващата смяна на маслото, за да виждате колко остава.</p>
        )}

        <ul className="mx-1 mt-3">
          {due.map((d) => (
            <li key={d.name} className="flex min-h-14 items-center justify-between gap-3">
              <TwoLines title={d.name} note={d.date && shortDate(d.date)} />
              {d.date ? <DueBadge date={d.date} soon={30} tint="bg-honey" /> : <button onClick={() => setSheet('edit')} className="h-11 px-2 font-extrabold text-pine">Добави дата</button>}
            </li>
          ))}
        </ul>

        <h2 className="mx-1 mt-4 mb-1">За сервиза и магазина</h2>
        <dl className="mx-1">
          {[['Модел', car.info], ['Гуми', car.tires], ['Масло', car.oil_spec], ['Другите гуми', car.spare_tires]].map(([k, v]) => (
            <div key={k} className="flex min-h-10 items-center justify-between gap-4"><dt className="shrink-0 text-soft">{k}</dt><dd className="text-right font-extrabold">{v || 'не е вписано'}</dd></div>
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
      {sheet === 'log' && <LogSheet car={car} onClose={close} />}
      {sheet && typeof sheet === 'object' && <LogSheet car={car} entry={sheet} onClose={close} />}
    </main>
  )
}
