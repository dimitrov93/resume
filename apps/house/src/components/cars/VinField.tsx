'use client'

import { useRef, useState } from 'react'
import { Field } from '@/components/ui'
import { cleanVin } from '@/lib/plate'
import { carOf, readVin } from '@/lib/readVin'
import { engineLabel, wholeVin, type Engine, type VinCar } from '@/lib/vin'

type Props = { value: string; engine: string; onChange: (vin: string) => void; onCar: (car: VinCar) => void; onEngine: (engine: Engine) => void }
type Found = { car: VinCar | null; /** From the AI, so it can be wrong. */ guess?: boolean; asking: boolean; problem?: string }

/** The VIN. Once it is whole, the car is found by itself, and the engine is chosen from those of the model, because a VIN does not say it. */
export function VinField({ value, engine, onChange, onCar, onEngine }: Props) {
  const [found, setFound] = useState<Found | null>(null)
  const asked = useRef(wholeVin(value))
  const vin = wholeVin(value)
  const look = async (vin: string) => {
    asked.current = vin
    const known = carOf(vin)
    if (known) onCar(known)
    setFound({ car: known, asking: true })
    const answer = await readVin(vin)
    // The VIN was changed meanwhile.
    if (asked.current !== vin) return
    if (typeof answer === 'string') return setFound({ car: known, asking: false, problem: answer })
    setFound({ car: answer, guess: !known, asking: false })
    if (!known) onCar(answer)
  }
  const change = (text: string) => {
    onChange(text)
    const next = wholeVin(text)
    if (next && next !== asked.current) return void look(next)
    if (!next) {
      asked.current = null
      setFound(null)
    }
  }
  const length = cleanVin(value).length
  const { car, guess, asking, problem }: Found = found ?? { car: null, asking: false }
  return (
    <div className="grid gap-2">
      <Field label="VIN (номер на рамата)" placeholder="17 знака" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={24} value={value} onChange={(e) => change(e.target.value)} />
      {car && <p role="status" className={`font-extrabold ${guess ? 'text-honey-ink' : 'text-leaf-ink'}`}>{guess ? `Прилича на ${car.info}. Провери дали е така.` : `Намерих: ${car.info}`}</p>}
      {asking && <p role="status" className="animate-pulse font-extrabold text-pine">{car ? 'Търся двигателите…' : 'Търся колата…'}</p>}
      {problem && (
        <div className="flex items-center justify-between gap-3">
          <p role="alert" className="font-extrabold text-coral-ink">{car ? 'Двигателите не се заредиха.' : problem}</p>
          <button type="button" onClick={() => vin && void look(vin)} className="soft-btn h-11 shrink-0 px-4 text-[16px]">Опитай пак</button>
        </div>
      )}
      {!found && (length >= 17 && !vin ? (
        <p role="alert" className="font-extrabold text-coral-ink">VIN номерът е от 17 знака, без буквите I, O и Q.</p>
      ) : !vin && (
        <p className="note">{length ? `${length} от 17 знака` : 'Сложи го и ще попълня модела и годината.'}</p>
      ))}
      {!found && vin && !engine && <button type="button" onClick={() => void look(vin)} className="soft-btn h-11 text-[16px]">Попълни по този VIN</button>}
      {car && car.engines.length > 0 && (
        <label className="pop grid gap-1.5">
          <span className="text-[15px] font-extrabold">Кой е двигателят?</span>
          <select className="field" value={car.engines.some((e) => engineLabel(e) === engine) ? engine : ''} onChange={(e) => onEngine(car.engines.find((o) => engineLabel(o) === e.target.value)!)}>
            <option value="" disabled>Избери от списъка</option>
            {car.engines.map((e) => <option key={engineLabel(e)}>{engineLabel(e)}</option>)}
          </select>
          <span className="note">VIN номерът не го казва. В талона мощността е в киловати (P.2).</span>
        </label>
      )}
    </div>
  )
}
