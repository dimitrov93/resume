'use client'

import { useEffect, useRef } from 'react'

/** The height of a number; the same as in the class `h-11`. */
const STEP = 44

/** Numbers that turn with a finger; the one in the middle is chosen. A new `key` puts it on another value. */
export function Wheel({ label, values, value, onPick }: { label: string; values: string[]; value: string; onPick: (value: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const first = useRef(values.indexOf(value))
  useEffect(() => void ref.current?.scrollTo({ top: first.current * STEP }), [])
  const at = values.indexOf(value)
  const turn = (to: number) => ref.current?.scrollTo({ top: to * STEP, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return (
    <div
      ref={ref}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={Number(value)}
      aria-valuetext={value}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        turn(at + (e.key === 'ArrowDown' ? 1 : -1))
      }}
      onScroll={(e) => {
        const now = values[Math.min(values.length - 1, Math.max(0, Math.round(e.currentTarget.scrollTop / STEP)))]
        if (now !== value) onPick(now)
      }}
      className="wheel"
    >
      {values.map((v, i) => (
        <button key={v} type="button" tabIndex={-1} onClick={() => turn(i)} className={`block h-11 w-full snap-center text-center tabular-nums ${v === value ? 'text-[32px] font-black text-honey-ink' : 'text-[23px] font-extrabold text-soft'}`}>{v}</button>
      ))}
    </div>
  )
}
