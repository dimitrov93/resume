'use client'

import { useState } from 'react'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { VinField } from '@/components/cars/VinField'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { newFields, toCarFields, toPapers } from '@/lib/carPaper'
import { OIL_INTERVAL, PAINTS, km, readKm } from '@/lib/cars'
import { todayIso } from '@/lib/dates'
import { cleanPlate, cleanVin, isVin } from '@/lib/plate'
import { readCar } from '@/lib/readCar'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { Car, CarLog, Paint } from '@/lib/types'

/** A new car asks only for what makes it that car; the rest is filled in later, on its page. */
export function CarSheet({ car, onClose, onAdded }: { car?: Car; onClose: () => void; onAdded?: (id: string) => void }) {
  const { data, add, edit, remove, dropDocument, say } = useStore()
  const [f, setF] = useState({
    name: car?.name ?? '',
    info: car?.info ?? '',
    km: String(car?.km ?? ''),
    oil_due_km: String(car?.oil_due_km ?? ''),
    oil_interval_km: String(car?.oil_interval_km ?? OIL_INTERVAL),
    vignette_due: car?.vignette_due ?? '',
    insurance_due: car?.insurance_due ?? '',
    inspection_due: car?.inspection_due ?? '',
    casco_due: car?.casco_due ?? '',
    tires: car?.tires ?? '',
    oil_spec: car?.oil_spec ?? '',
    spare_tires: car?.spare_tires ?? '',
    plate: car?.plate ?? '',
    vin: car?.vin ?? '',
    engine: car?.engine ?? '',
    power_hp: String(car?.power_hp ?? ''),
  })
  const [scan, setScan] = useState<'reading' | { text: string; failed: boolean } | null>(null)
  const [papers, setPapers] = useState(car?.papers ?? {})
  const [fromVin, setFromVin] = useState('')
  const [paint, setPaint] = useState<Paint>(car?.paint ?? 'light')
  const bind = (key: keyof typeof f) => ({ value: f[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [key]: e.target.value }) })
  const read = async (files: File[]) => {
    setScan('reading')
    const reading = await readCar(files)
    if (typeof reading === 'string') return setScan({ text: reading, failed: true })
    const found = toCarFields(reading)
    const more = toPapers(reading)
    if (!Object.keys({ ...found, ...more }).length) return setScan({ text: 'Не се чете нищо за колата. Опитай по-отблизо и на светло.', failed: true })
    setF((old) => ({ ...old, ...newFields(old, found) }))
    setPapers((old) => ({ ...old, ...more }))
    if (reading.paint) setPaint(reading.paint)
    setScan({ text: 'Попълних каквото намерих. Прегледай го и запиши.', failed: false })
  }
  const save = async () => {
    const plate = cleanPlate(f.plate)
    const vin = cleanVin(f.vin)
    if (vin && !isVin(vin)) {
      say('VIN номерът е от 17 знака, без буквите I, O и Q.')
      return false
    }
    const name = f.name.trim() || f.info.split(',')[0].trim().slice(0, 40)
    if (!name) {
      say('Напиши модела на колата.')
      return false
    }
    const row = {
      ...f,
      name,
      paint,
      plate,
      vin,
      power_hp: readKm(f.power_hp) || null,
      km: readKm(f.km),
      oil_due_km: readKm(f.oil_due_km),
      oil_interval_km: readKm(f.oil_interval_km) || OIL_INTERVAL,
      vignette_due: f.vignette_due || null,
      insurance_due: f.insurance_due || null,
      inspection_due: f.inspection_due || null,
      casco_due: f.casco_due || null,
      papers,
      // What the official check said is about the old plate, or older than the date written now.
      ...(plate !== (car?.plate ?? '') && { vignette_found: null, vignette_checked_at: null }),
      ...(f.vignette_due !== (car?.vignette_due ?? '') && { vignette_found: null }),
    }
    if (car) return edit('cars', car.id, row)
    const id = await add('cars', { ...row, position: Math.max(-1, ...data.cars.map((c) => c.position)) + 1 })
    if (id) onAdded?.(id)
    return !!id
  }
  const drop = async () => {
    const ok = await remove('cars', car!.id)
    if (ok && car?.photo && 'path' in car.photo) void dropDocument(car.photo.path)
    return ok
  }
  return (
    <Sheet title={car ? 'Данни за колата' : 'Нова кола'} onClose={onClose}>
      <SheetForm save={save} remove={car && drop}>
        <VinField
          value={f.vin}
          engine={f.engine && `${f.engine}, ${f.power_hp} к.с.`}
          onChange={(vin) => setF((old) => ({ ...old, vin }))}
          onCar={({ info }) => {
            // Only over what an earlier VIN filled in: what the person wrote stays.
            setF((old) => ({ ...old, info: !old.info.trim() || old.info === fromVin ? info : old.info }))
            setFromVin(info)
          }}
          onEngine={(e) => setF((old) => ({ ...old, engine: e.name, power_hp: String(e.power_hp) }))}
        />
        <div className="rounded-[22px] bg-ground p-3.5">
          {scan === 'reading' ? (
            <p role="status" className="grid h-12 place-items-center font-extrabold text-pine"><span className="animate-pulse">Чета…</span></p>
          ) : (
            <PhotoPick label="Или снимай документите" className="soft-btn h-12" onPick={(files) => void read(files)} />
          )}
          {scan && scan !== 'reading' ? (
            <p role={scan.failed ? 'alert' : 'status'} className={`mt-2 text-center font-extrabold ${scan.failed ? 'text-coral-ink' : 'text-leaf-ink'}`}>{scan.text}</p>
          ) : (
            <p className="note mt-2 text-center">Талон (двете страни), гражданска, каско или преглед. Снимай само данните за колата и закрий името и ЕГН: снимката се чете от Gemini на Google и не се пази тук.</p>
          )}
        </div>
        <Field label="Модел и година" placeholder="например Audi A6, 2012" maxLength={80} {...bind('info')} />
        <Field label="Име в гаража" placeholder={f.info.split(',')[0].trim() || 'както я наричате'} maxLength={40} {...bind('name')} />
        <Field label="Регистрационен номер" autoCapitalize="characters" maxLength={14} {...bind('plate')} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Двигател" placeholder="3.0 дизел" maxLength={60} {...bind('engine')} />
          <Field label="Конски сили" inputMode="numeric" maxLength={4} {...bind('power_hp')} />
        </div>
        <Chips label="Цвят" options={keysOf(PAINTS).map((value) => ({ value, label: PAINTS[value].label }))} value={paint} onPick={setPaint} />
        {car ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Километри" inputMode="numeric" {...bind('km')} />
              <Field label="Масло на (км)" inputMode="numeric" {...bind('oil_due_km')} />
            </div>
            <Field label="Масло през колко км" inputMode="numeric" {...bind('oil_interval_km')} />
            <Field label="Винетка до" type="date" {...bind('vignette_due')} />
            <Field label="Гражданска до" type="date" {...bind('insurance_due')} />
            <Field label="Технически преглед до" type="date" {...bind('inspection_due')} />
            <Field label="Каско до" type="date" {...bind('casco_due')} />
            <Field label="Гуми" placeholder="размер" maxLength={60} {...bind('tires')} />
            <Field label="Масло" placeholder="вид и норма" maxLength={60} {...bind('oil_spec')} />
            <Field label="Другите гуми" placeholder="къде са" maxLength={60} {...bind('spare_tires')} />
          </>
        ) : (
          <>
            {/* Only when they were read from a photo. */}
            {f.insurance_due && <Field label="Гражданска до" type="date" {...bind('insurance_due')} />}
            {f.inspection_due && <Field label="Технически преглед до" type="date" {...bind('inspection_due')} />}
            {f.casco_due && <Field label="Каско до" type="date" {...bind('casco_due')} />}
          </>
        )}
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
