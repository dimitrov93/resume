'use client'

import { useEffect, useRef, useState } from 'react'
import { UNITS, less, more, showAmount, type Unit } from '@/lib/units'
import { Icon } from './Icon'

type Props = { name: string; amount: number; unit: Unit }

/** A plus on its own; once there is an amount, minus, "1,5 кг" and plus. The amount opens the phone's own menu with the units. */
export function Stepper({ name, amount, unit, onChange, onUnit }: Props & { onChange: (amount: number) => void; onUnit: (unit: Unit) => void }) {
  if (!amount)
    return (
      <button aria-label={`Добави ${name}`} onClick={() => onChange(more(0, unit))} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-mist text-pine">
        <Icon name="plus" size={22} weight={3} />
      </button>
    )
  const lower = less(amount, unit)
  return (
    <span className="flex shrink-0 items-center rounded-2xl bg-pine text-white">
      <button aria-label={lower ? `Намали ${name}` : `Махни ${name}`} onClick={() => onChange(lower)} className="press grid h-11 w-10 place-items-center"><Icon name="minus" size={20} weight={3} /></button>
      <span className="relative grid h-11 min-w-12 place-items-center rounded-lg focus-within:outline-3 focus-within:outline-sun">
        <span aria-live="polite" className="text-[16px] leading-5 font-black whitespace-nowrap tabular-nums underline decoration-white/60 decoration-dotted decoration-2 underline-offset-4">{showAmount(amount, unit)}</span>
        <select aria-label={`Мярка за ${name}`} value={unit} onChange={(e) => onUnit(e.target.value as Unit)} className="absolute inset-0 size-full cursor-pointer appearance-none text-[16px] text-ink opacity-0">
          {(Object.keys(UNITS) as Unit[]).map((u) => <option key={u} value={u}>{UNITS[u].name}</option>)}
        </select>
      </span>
      <button aria-label={`Увеличи ${name}`} onClick={() => onChange(more(amount, unit))} className="press grid h-11 w-10 place-items-center"><Icon name="plus" size={20} weight={3} /></button>
    </span>
  )
}

/** A stepper that shows every tap at once and saves only the last amount, half a second later. */
export function SavedStepper({ name, amount, unit, save, saveUnit }: Props & { save: (amount: number) => Promise<unknown>; saveUnit: (unit: Unit) => Promise<unknown> }) {
  const [draft, setDraft] = useState<number | null>(null)
  const job = useRef<{ timer: ReturnType<typeof setTimeout>; run: () => void } | null>(null)
  useEffect(() => () => {
    if (!job.current) return
    clearTimeout(job.current.timer)
    job.current.run()
  }, [])
  const change = (next: number) => {
    if (job.current) clearTimeout(job.current.timer)
    setDraft(next)
    const run = () => {
      job.current = null
      void save(next).then(() => job.current || setDraft(null))
    }
    job.current = { timer: setTimeout(run, next ? 500 : 0), run }
  }
  const pickUnit = async (next: Unit) => {
    // Save an amount that is still waiting first, because the new unit converts it.
    if (job.current) {
      clearTimeout(job.current.timer)
      job.current = null
      await save(draft ?? amount)
      await new Promise((done) => setTimeout(done, 30))
    }
    await saveUnit(next)
    setDraft(null)
  }
  return <Stepper name={name} amount={draft ?? amount} unit={unit} onChange={change} onUnit={(u) => void pickUnit(u)} />
}
