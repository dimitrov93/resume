'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Bar, Chips, Field, Segmented, Sheet, SheetForm } from '@/components/ui'
import { daysUntil, inDays, shortDate, todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { Car, CarLog, Paint } from '@/lib/types'

const PAINTS: Record<Paint, { label: string; hex: string }> = {
  light: { label: 'Светла', hex: '#e3eeea' },
  dark: { label: 'Тъмна', hex: '#5d6f6b' },
  red: { label: 'Червена', hex: '#e5533d' },
  blue: { label: 'Синя', hex: '#5b9bd5' },
  amber: { label: 'Жълта', hex: '#f5b82e' },
}
const km = (n: number) => n.toLocaleString('bg-BG')
const number = (s: string) => (s.replace(/\D/g, '') ? Number(s.replace(/\D/g, '')) : null)

function CarSheet({ car, onClose }: { car?: Car; onClose: () => void }) {
  const { data, add, edit, remove, say } = useStore()
  const [f, setF] = useState({
    name: car?.name ?? '',
    info: car?.info ?? '',
    km: String(car?.km ?? ''),
    oil_due_km: String(car?.oil_due_km ?? ''),
    oil_interval_km: String(car?.oil_interval_km ?? 15000),
    vignette_due: car?.vignette_due ?? '',
    insurance_due: car?.insurance_due ?? '',
    inspection_due: car?.inspection_due ?? '',
    tires: car?.tires ?? '',
    oil_spec: car?.oil_spec ?? '',
    spare_tires: car?.spare_tires ?? '',
  })
  const [paint, setPaint] = useState<Paint>(car?.paint ?? 'light')
  const bind = (key: keyof typeof f) => ({ value: f[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [key]: e.target.value }) })
  const save = async () => {
    if (!f.name.trim()) {
      say('Напиши име на колата.')
      return false
    }
    const row = {
      ...f,
      name: f.name.trim(),
      paint,
      km: number(f.km),
      oil_due_km: number(f.oil_due_km),
      oil_interval_km: number(f.oil_interval_km) || 15000,
      vignette_due: f.vignette_due || null,
      insurance_due: f.insurance_due || null,
      inspection_due: f.inspection_due || null,
    }
    return car ? edit('cars', car.id, row) : !!(await add('cars', { ...row, position: data.cars.length }))
  }
  return (
    <Sheet title={car ? 'Данни за колата' : 'Нова кола'} onClose={onClose}>
      <SheetForm save={save} remove={car && (() => remove('cars', car.id))}>
        <Field label="Име" maxLength={40} {...bind('name')} />
        <Field label="Година и модел" maxLength={80} {...bind('info')} />
        <Chips label="Цвят" options={(Object.keys(PAINTS) as Paint[]).map((value) => ({ value, label: PAINTS[value].label }))} value={paint} onPick={setPaint} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Километри" inputMode="numeric" {...bind('km')} />
          <Field label="Масло на (км)" inputMode="numeric" {...bind('oil_due_km')} />
        </div>
        <Field label="Масло през колко км" inputMode="numeric" {...bind('oil_interval_km')} />
        <Field label="Винетка до" type="date" {...bind('vignette_due')} />
        <Field label="Гражданска до" type="date" {...bind('insurance_due')} />
        <Field label="Технически преглед до" type="date" {...bind('inspection_due')} />
        <Field label="Гуми" placeholder="размер" maxLength={60} {...bind('tires')} />
        <Field label="Масло" placeholder="вид и норма" maxLength={60} {...bind('oil_spec')} />
        <Field label="Другите гуми" placeholder="къде са" maxLength={60} {...bind('spare_tires')} />
      </SheetForm>
    </Sheet>
  )
}

function KmSheet({ car, onClose }: { car: Car; onClose: () => void }) {
  const { edit, say } = useStore()
  const [value, setValue] = useState(String(car.km ?? ''))
  const save = async () => {
    const next = number(value)
    if (next === null) {
      say('Напиши километрите.')
      return false
    }
    return edit('cars', car.id, { km: next })
  }
  return (
    <Sheet title="Колко е навъртяла?" onClose={onClose}>
      <SheetForm save={save}>
        <Field label="Километри" inputMode="numeric" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
      </SheetForm>
    </Sheet>
  )
}

function LogSheet({ car, entry, onClose }: { car: Car; entry?: CarLog; onClose: () => void }) {
  const { add, edit, remove, say } = useStore()
  const [what, setWhat] = useState(entry?.what ?? '')
  const [date, setDate] = useState(entry?.happened_on ?? todayIso())
  const [at, setAt] = useState(String(entry ? (entry.km ?? '') : (car.km ?? '')))
  const [oil, setOil] = useState(false)
  const save = async () => {
    if (!what.trim() || !date) {
      say('Напиши какво е правено и кога.')
      return false
    }
    const row = { car_id: car.id, what: what.trim(), happened_on: date, km: number(at) }
    const ok = entry ? await edit('car_log', entry.id, row) : !!(await add('car_log', row))
    if (ok && row.km !== null) {
      const patch = { ...(row.km > (car.km ?? 0) && { km: row.km }), ...(oil && { oil_due_km: row.km + car.oil_interval_km }) }
      if (Object.keys(patch).length) await edit('cars', car.id, patch)
    }
    return ok
  }
  return (
    <Sheet title="Какво е правено?" onClose={onClose}>
      <SheetForm save={save} remove={entry && (() => remove('car_log', entry.id))}>
        <Field label="Какво" autoFocus={!entry} placeholder="например предни накладки" maxLength={300} value={what} onChange={(e) => setWhat(e.target.value)} />
        <Field label="Кога" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Field label="На колко километра" inputMode="numeric" value={at} onChange={(e) => setAt(e.target.value)} />
        {!entry && (
          <label className="flex min-h-11 items-center gap-3 font-extrabold">
            <input type="checkbox" checked={oil} onChange={(e) => setOil(e.target.checked)} className="size-6 accent-pine" />
            Сменено е маслото, следващото след {km(car.oil_interval_km)} км
          </label>
        )}
      </SheetForm>
    </Sheet>
  )
}

export default function CarsPage() {
  const { data } = useStore()
  const [picked, setPicked] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'new' | 'edit' | 'km' | 'log' | CarLog | null>(null)
  const car = data.cars.find((c) => c.id === picked) ?? data.cars[0]
  const close = () => setSheet(null)

  if (!car)
    return (
      <main className="page">
        <h1>Коли</h1>
        <p className="my-4 text-soft">Още няма записана кола.</p>
        <button className="main-btn" onClick={() => setSheet('new')}>Добави кола</button>
        {sheet === 'new' && <CarSheet onClose={close} />}
      </main>
    )

  const oilLeft = car.km !== null && car.oil_due_km !== null ? car.oil_due_km - car.km : null
  const due = [
    { name: 'Винетка', date: car.vignette_due },
    { name: 'Гражданска', date: car.insurance_due },
    { name: 'Технически преглед', date: car.inspection_due },
  ].sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))
  const log = data.car_log.filter((l) => l.car_id === car.id)

  return (
    <main className="mx-auto max-w-[520px] bg-white" style={{ minHeight: '100dvh', paddingBottom: 'calc(env(safe-area-inset-bottom) + 110px)' }}>
      <div className="relative h-[288px] overflow-hidden bg-pine text-white">
        <svg aria-hidden viewBox="0 0 390 288" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 206c70-36 130-26 200-12s130-6 190-26v120H0z" fill="#2f8270" />
          <path d="M0 246h390v42H0z" fill="#12302b" />
        </svg>
        <div className="absolute left-[22px] right-4 flex items-start justify-between" style={{ top: 'calc(env(safe-area-inset-top) + 22px)' }}>
          <div className="min-w-0">
            <h1 className="truncate">{car.name}</h1>
            <button onClick={() => setSheet('km')} className="h-11 font-extrabold underline decoration-2 underline-offset-4">{car.km === null ? 'Добави километри' : `${km(car.km)} км`}</button>
          </div>
          <button aria-label="Промени данните за колата" onClick={() => setSheet('edit')} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="pencil" /></button>
        </div>
        <svg key={car.id} aria-hidden viewBox="0 0 306 110" className="pop absolute top-[148px] left-1/2 w-[306px] -translate-x-1/2">
          <path d="M10 88C8 70 14 60 34 56l52-8c24-22 48-30 86-30 34 0 52 9 74 26l36 7c12 3 16 14 14 37z" fill={PAINTS[car.paint].hex} />
          <path d="M98 48c16-15 36-20 62-20v20zM170 28c28 0 44 6 62 19l-62 1z" fill="#12302b" />
          <path d="M14 68h16M278 62h16" stroke="#f5b82e" strokeWidth="7" strokeLinecap="round" />
          <path d="M126 60h14M184 60h14" stroke="#12302b" strokeWidth="3" strokeLinecap="round" />
          {[68, 238].map((x) => (
            <g key={x}>
              <circle cx={x} cy="88" r="21" fill="#0a1d1a" />
              <circle cx={x} cy="88" r="10" fill="#e3eeea" />
            </g>
          ))}
        </svg>
      </div>

      <div className="relative -mt-6 rounded-t-[28px] bg-white px-[18px] pt-4">
        {data.cars.length > 1 && <Segmented label="Коя кола" options={data.cars.map((c) => ({ value: c.id, label: c.name }))} value={car.id} onPick={setPicked} />}

        {oilLeft !== null ? (
          <div className="mx-1 mt-4">
            <p className="flex justify-between font-extrabold"><span>До смяна на маслото</span><span className={oilLeft < 0 ? 'text-late' : ''}>{oilLeft < 0 ? `${km(-oilLeft)} км закъснение` : `${km(oilLeft)} км`}</span></p>
            <div className="mt-2 flex"><Bar value={1 - oilLeft / car.oil_interval_km} color={oilLeft < 1500 ? '#e5533d' : '#1d9a70'} /></div>
          </div>
        ) : (
          <p className="mx-1 mt-4 text-soft">Впишете километрите и следващата смяна на маслото, за да виждате колко остава.</p>
        )}

        <ul className="mx-1 mt-3">
          {due.map((d) => {
            const soon = d.date && daysUntil(d.date) <= 30
            return (
              <li key={d.name} className="flex min-h-14 items-center justify-between gap-3">
                <span><span className="block font-extrabold">{d.name}</span>{d.date && <span className="block text-[15px] leading-5 text-soft">{shortDate(d.date)}</span>}</span>
                {d.date ? (
                  <span className={`rounded-[13px] px-3 py-1.5 text-[15px] leading-5 font-extrabold ${daysUntil(d.date) < 0 ? 'bg-coral-tint text-coral-ink' : soon ? 'bg-[#ffd98a]' : 'bg-[#dfeae6]'}`}>{inDays(d.date)}</span>
                ) : (
                  <button onClick={() => setSheet('edit')} className="h-11 px-2 font-extrabold text-pine">Добави дата</button>
                )}
              </li>
            )
          })}
        </ul>

        <h2 className="mx-1 mt-4 mb-1">За сервиза и магазина</h2>
        <dl className="mx-1">
          {[['Модел', car.info], ['Гуми', car.tires], ['Масло', car.oil_spec], ['Другите гуми', car.spare_tires]].map(([k, v]) => (
            <div key={k} className="flex min-h-10 items-center justify-between gap-4"><dt className="shrink-0 text-soft">{k}</dt><dd className="text-right font-extrabold">{v || 'не е вписано'}</dd></div>
          ))}
        </dl>

        <div className="mx-1 mt-4 flex items-center justify-between">
          <h2>Какво е правено</h2>
          <button onClick={() => setSheet('log')} className="press h-11 rounded-2xl bg-mist px-4 text-[16px] font-extrabold text-pine">+ Запиши</button>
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
