'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

/** A plus on its own; once there is a count, minus, number and plus. */
export function Stepper({ name, count, onChange }: { name: string; count: number; onChange: (count: number) => void }) {
  if (!count)
    return (
      <button aria-label={`Добави ${name}`} onClick={() => onChange(1)} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-mist text-pine">
        <Icon name="plus" size={22} weight={3} />
      </button>
    )
  return (
    <span className="flex shrink-0 items-center rounded-2xl bg-pine text-white">
      <button aria-label={count === 1 ? `Махни ${name}` : `Намали ${name}`} onClick={() => onChange(count - 1)} className="press grid size-11 place-items-center"><Icon name="minus" size={20} weight={3} /></button>
      <span aria-live="polite" className="min-w-6 text-center text-[17px] font-black tabular-nums">{count}</span>
      <button aria-label={`Увеличи ${name}`} onClick={() => onChange(count + 1)} className="press grid size-11 place-items-center"><Icon name="plus" size={20} weight={3} /></button>
    </span>
  )
}

/** A stepper that shows every tap at once and saves only the last number, half a second later. */
export function SavedStepper({ name, count, save }: { name: string; count: number; save: (count: number) => Promise<unknown> }) {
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
  return <Stepper name={name} count={draft ?? count} onChange={(n) => change(Math.min(999, n))} />
}
