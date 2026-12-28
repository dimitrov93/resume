'use client'

import Link from 'next/link'
import { useEffect, useId, useRef } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { daysUntil, inDays } from '@/lib/dates'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id} className="text-[24px]! leading-[30px]!">{title}</h2>
        <button type="button" aria-label="Затвори" className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-ground" onClick={() => ref.current?.close()}>
          <Icon name="close" size={20} weight={2.6} />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export const confirmDelete = (question: string) => confirm(`${question} Това не може да се върне.`)

/** Form in a sheet: blocks double submits and closes only when saving worked. */
export function SheetForm({ save, remove, label = 'Запиши', children }: { save: () => Promise<boolean>; label?: string; remove?: () => Promise<boolean>; children: React.ReactNode }) {
  const busy = useRef(false)
  const run = (el: HTMLElement, job: () => Promise<boolean>) => {
    if (busy.current) return
    busy.current = true
    void job()
      .then((ok) => ok && el.closest('dialog')?.close())
      .finally(() => (busy.current = false))
  }
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(e.currentTarget, save)
      }}
    >
      {children}
      <button className="main-btn">{label}</button>
      {remove && (
        <button
          type="button"
          className="delete-btn"
          onClick={(e) => confirmDelete('Да го изтрия ли?') && run(e.currentTarget, remove)}
        >
          Изтрий
        </button>
      )}
    </form>
  )
}

export function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-[15px] font-extrabold">{label}</span>
      <input autoComplete="off" {...input} className="field min-w-0" />
    </label>
  )
}

export function Area({ label, ...input }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-[15px] font-extrabold">{label}</span>
      <textarea rows={5} {...input} className="field h-auto! min-w-0 py-3" />
    </label>
  )
}

export type Option<T> = { value: T; label: string; icon?: React.ReactNode }

export function Chips<T>({ label, options, value, onPick }: { label: string; options: Option<T>[]; value: T; onPick: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.label}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onPick(o.value)}
          className="press flex h-11 items-center gap-2 rounded-2xl bg-chip px-3.5 text-[16px] font-extrabold aria-pressed:bg-pine aria-pressed:text-white"
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Segmented<T>({ label, options, value, onPick }: { label: string; options: Option<T>[]; value: T; onPick: (value: T) => void }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div role="group" aria-label={label} className="relative flex h-12 rounded-[18px] bg-line p-1">
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-[14px] bg-white transition-transform duration-300 ease-spring"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button key={o.label} type="button" aria-pressed={o.value === value} onClick={() => onPick(o.value)} className="relative min-w-0 flex-1 truncate px-1 text-[16px] font-extrabold">
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function AddButton({ label, onClick, floating = true }: { label: string; onClick: () => void; floating?: boolean }) {
  const button = (
    <button aria-label={label} onClick={onClick} className={`press pointer-events-auto grid size-[60px] shrink-0 place-items-center rounded-[22px] bg-sun ${floating ? 'shadow-[0_6px_16px_rgb(18_48_43/0.24)]' : ''}`}>
      <Icon name="plus" size={30} weight={3} />
    </button>
  )
  if (!floating) return button
  return (
    <div className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[520px] justify-end px-[18px]" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 94px)' }}>
      {button}
    </div>
  )
}

/** How far along something is, from 0 to 1. */
export function Bar({ value, late = false }: { value: number; late?: boolean }) {
  return (
    <div className="h-3 flex-1 overflow-hidden rounded-full bg-line">
      <div className={`h-full rounded-full transition-transform duration-500 ease-out ${late ? 'bg-coral' : 'bg-leaf'}`} style={{ transform: `translateX(${Math.min(100, Math.max(0, value * 100)) - 100}%)` }} />
    </div>
  )
}

/** A row of choices that scrolls sideways past the edges of the page. */
export const PillRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div role="group" aria-label={label} className="-mx-[18px] mt-3 flex gap-2 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">{children}</div>
)
export const Pill = ({ on, onPick, children }: { on: boolean; onPick: () => void; children: React.ReactNode }) => (
  <button aria-pressed={on} onClick={(e) => { onPick(); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }) }} className="press flex h-11 shrink-0 items-center gap-2 rounded-2xl bg-white px-4 text-[16px] font-extrabold whitespace-nowrap aria-pressed:bg-pine aria-pressed:text-white">
    {children}
  </button>
)

/** An icon on a coloured square; `tint` has the colours. */
export const Tile = ({ icon, tint, size = 24, weight, className = '' }: { icon: IconName; tint: string; size?: number; weight?: number; className?: string }) => (
  <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tint} ${className}`}><Icon name={icon} size={size} weight={weight} /></span>
)

/** A name with a small grey line under it; takes the free space in a row. */
export const TwoLines = ({ title, note }: { title: React.ReactNode; note?: React.ReactNode }) => (
  <span className="min-w-0 flex-1">
    <span className="block font-extrabold break-words">{title}</span>
    {note && <span className="note block break-words">{note}</span>}
  </span>
)

/** How many days are left. `soon`: from how many days on it stands out, and with what. */
export function DueBadge({ date, soon, tint }: { date: string; soon: number; tint: string }) {
  const left = daysUntil(date)
  return <span className={`shrink-0 rounded-[13px] px-3 py-1.5 text-[15px] leading-5 font-extrabold ${left < 0 ? 'bg-coral-tint text-coral-ink' : left <= soon ? tint : 'bg-chip'}`}>{inDays(date)}</span>
}

export const BackLink = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} aria-label={label} className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></Link>
)

/** An empty box in the place of something that is still loading. */
export const Loading = ({ className }: { className: string }) => <div role="status" aria-label="Зарежда се" className={className} />
