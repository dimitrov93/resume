'use client'

import { useState } from 'react'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { OIL_INTERVAL, PAINTS, km, readKm } from '@/lib/cars'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { Car, CarLog, Paint } from '@/lib/types'

export function CarSheet({ car, onClose }: { car?: Car; onClose: () => void }) {
  const { data, add, edit, remove, say } = useStore()
  const [f, setF] = useState({
    name: car?.name ?? '',
    info: car?.info ?? '',
    km: String(car?.km ?? ''),
    oil_due_km: String(car?.oil_due_km ?? ''),
    oil_interval_km: String(car?.oil_interval_km ?? OIL_INTERVAL),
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
      km: readKm(f.km),
      oil_due_km: readKm(f.oil_due_km),
      oil_interval_km: readKm(f.oil_interval_km) || OIL_INTERVAL,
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
        <Chips label="Цвят" options={keysOf(PAINTS).map((value) => ({ value, label: PAINTS[value].label }))} value={paint} onPick={setPaint} />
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

export function KmSheet({ car, onClose }: { car: Car; onClose: () => void }) {
  const { edit, say } = useStore()
  const [value, setValue] = useState(String(car.km ?? ''))
  const save = async () => {
    const next = readKm(value)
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

export function LogSheet({ car, entry, onClose }: { car: Car; entry?: CarLog; onClose: () => void }) {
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
    const row = { car_id: car.id, what: what.trim(), happened_on: date, km: readKm(at) }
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
