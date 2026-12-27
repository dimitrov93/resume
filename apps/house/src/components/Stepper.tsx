'use client'

import { useEffect, useRef, useState } from 'react'
import { less, more, showAmount, type Unit } from '@/lib/units'
import { Icon } from './Icon'

type Props = { name: string; amount: number; unit: Unit }

/** A plus on its own; once there is an amount, minus, "1,5 кг" and plus. */
export function Stepper({ name, amount, unit, onChange }: Props & { onChange: (amount: number) => void }) {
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
      <span aria-live="polite" className="min-w-10 text-center text-[16px] font-black whitespace-nowrap tabular-nums">{showAmount(amount, unit)}</span>
      <button aria-label={`Увеличи ${name}`} onClick={() => onChange(more(amount, unit))} className="press grid h-11 w-10 place-items-center"><Icon name="plus" size={20} weight={3} /></button>
    </span>
  )
}

/** A stepper that shows every tap at once and saves only the last amount, half a second later. */
export function SavedStepper({ name, amount, unit, save }: Props & { save: (amount: number) => Promise<unknown> }) {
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
  return <Stepper name={name} amount={draft ?? amount} unit={unit} onChange={change} />
}
