'use client'

import { useRef, useState } from 'react'
import { ScanGuide } from '@/components/cars/ScanGuide'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { Field, Sheet, SheetForm } from '@/components/ui'
import { PAPERS, carTexts, isRough, isSameThird, newFields, toCarFields, toPapers, type CarFields, type CarPapers } from '@/lib/carPaper'
import { readKm, type Due } from '@/lib/cars'
import { showPlate } from '@/lib/plate'
import { readCar } from '@/lib/readCar'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { Car, Paint } from '@/lib/types'

const LABELS: Record<keyof CarFields, { label: string; type?: string; inputMode?: 'numeric' }> = {
  insurance_due: { label: 'Гражданска до', type: 'date' },
  casco_due: { label: 'Каско до', type: 'date' },
  inspection_due: { label: 'Технически преглед до', type: 'date' },
  info: { label: 'Модел и година' },
  plate: { label: 'Регистрационен номер' },
  vin: { label: 'VIN' },
  engine: { label: 'Двигател' },
  power_hp: { label: 'Конски сили', inputMode: 'numeric' },
  km: { label: 'Километри', inputMode: 'numeric' },
}
type Found = { fields: CarFields; papers: CarPapers; paint: Paint | null; rough: boolean; /** The insurance was read without its last day. */ noDate: boolean; /** The number of another car on the paper. */ other: string }

/** Photos of the papers of a car. What they add is shown to be looked over and is saved only then. */
export function ScanSheet({ car, about, onClose }: { car: Car; /** The date it was opened from. */ about?: Due; onClose: (saved: boolean) => void }) {
  const { edit } = useStore()
  const saved = useRef(false)
  const close = () => onClose(saved.current)
  const [state, setState] = useState<'pick' | 'reading' | { problem: string }>('pick')
  const [found, setFound] = useState<Found | null>(null)

  const read = async (files: File[]) => {
    setState('reading')
    const r = await readCar(files)
    if (typeof r === 'string') return setState({ problem: r })
    const all = toCarFields(r)
    const other = car.vin && all.vin && all.vin !== car.vin ? all.vin : car.plate && all.plate && all.plate !== car.plate ? showPlate(all.plate) : ''
    const fields = newFields(carTexts(car), all)
    // The number of a car that already has one is changed only by hand.
    if (car.vin) delete fields.vin
    if (car.plate) delete fields.plate
    const rough = isRough(r)
    if (rough && isSameThird(car.insurance_due ?? '', all.insurance_due ?? '')) delete fields.insurance_due
    const noDate = r.has_insurance && !all.insurance_due
    if (noDate) fields.insurance_due = ''
    const papers = Object.fromEntries(Object.entries(toPapers(r)).filter(([k, v]) => car.papers[k as keyof CarPapers] !== v)) as CarPapers
    const paint = r.paint && r.paint !== car.paint ? r.paint : null
    if (!other && !paint && !Object.keys({ ...fields, ...papers }).length) {
      return setState({ problem: Object.keys({ ...all, ...toPapers(r) }).length ? 'Всичко от този документ вече е записано.' : 'Не се чете нищо за колата. Опитай по-отблизо и на светло.' })
    }
    setFound({ fields, papers, paint, rough: rough && !!fields.insurance_due, noDate, other })
  }

  if (!found) {
    return (
      <Sheet title={about ? 'Какво да снимаш' : 'Снимай документ'} onClose={close}>
        <ScanGuide about={about} />
        <div className="mt-3">
          {state === 'reading' ? (
            <p role="status" className="grid h-14 place-items-center font-extrabold text-pine"><span className="animate-pulse">Чета…</span></p>
          ) : (
            <PhotoPick label="Снимай или избери" className="main-btn" onPick={(files) => void read(files)} />
          )}
        </div>
        {typeof state === 'object' && <p role="alert" className="mt-3 text-center font-extrabold text-coral-ink">{state.problem}</p>}
        <p className="note mt-3">До 4 снимки наведнъж. Закрий името и ЕГН, ако ги има: снимката се чете от Gemini на Google и не се пази тук.</p>
      </Sheet>
    )
  }

  const { fields, papers, paint, rough, noDate, other } = found
  const save = async () => {
    const { power_hp, km, insurance_due, casco_due, inspection_due, ...texts } = fields
    const ok = await edit('cars', car.id, {
      ...texts,
      ...(power_hp !== undefined && { power_hp: readKm(power_hp) || null }),
      ...(km !== undefined && { km: readKm(km) }),
      ...(insurance_due && { insurance_due }),
      ...(casco_due !== undefined && { casco_due: casco_due || null }),
      ...(inspection_due !== undefined && { inspection_due: inspection_due || null }),
      ...(paint && { paint }),
      papers: Object.fromEntries(Object.entries({ ...car.papers, ...papers }).filter(([, v]) => v.trim())),
    })
    saved.current = ok
    return ok
  }
  return (
    <Sheet key="found" title="Провери и запиши" onClose={close}>
      {other && <p role="alert" className="mb-4 rounded-2xl bg-coral-tint p-3 font-extrabold text-coral-ink">На документа е {other}, а не номерът на „{car.name}“. Запиши само ако е за тази кола.</p>}
      <SheetForm save={save}>
        {keysOf(LABELS).filter((k) => fields[k] !== undefined).map((k) => (
          <div key={k} className="grid gap-1.5">
            <Field {...LABELS[k]} maxLength={80} value={fields[k]} onChange={(e) => setFound({ ...found, fields: { ...fields, [k]: e.target.value } })} />
            {k === 'insurance_due' && noDate && <p role="alert" className="font-extrabold text-coral-ink">Датата не се прочете. Избери я според дупките по ръба или снимай пак само картончето.</p>}
            {k === 'insurance_due' && rough && <p className="note">Стикерът показва само десетдневката и това е първият ѝ ден. Точната дата е на контролния талон.</p>}
          </div>
        ))}
        {keysOf(PAPERS).filter((k) => papers[k] !== undefined).map((k) => (
          <Field key={k} label={PAPERS[k]} maxLength={60} value={papers[k]} onChange={(e) => setFound({ ...found, papers: { ...papers, [k]: e.target.value } })} />
        ))}
      </SheetForm>
    </Sheet>
  )
}
