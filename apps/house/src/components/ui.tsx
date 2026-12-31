'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { daysUntil, inDays } from '@/lib/dates'
import { useHomes } from '@/lib/homes'
import { usePullDown } from '@/lib/usePullDown'
import { useBack } from '@/lib/useTrail'

/** Shows that a dialog can be pulled down. */
const Grip = ({ tall }: { tall?: boolean }) => <span aria-hidden className={`grip ${tall ? 'bg-edge/45' : 'bg-line'}`} />

export function Sheet({ title, onClose, end, tall = false, stage, children }: { title: string; onClose: () => void; /** A picture at the top instead of the title. */ stage?: React.ReactNode; /** Next to the button for closing. */ end?: React.ReactNode; /** A page of its own over another sheet: the full height, on the ground colour. */ tall?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    // The browser goes to the first button and iPhone draws a ring around it.
    if (document.activeElement?.matches('button')) dialog.focus()
  }, [])
  usePullDown(ref)
  const shut = (
    <button type="button" aria-label="Затвори" className={`close press grid size-11 shrink-0 place-items-center rounded-2xl ${tall || stage ? 'bg-white' : 'bg-ground'}`} onClick={() => ref.current?.close()}>
      <Icon name="close" size={20} weight={2.6} />
    </button>
  )
  // In React the closing of a sheet over this one arrives here too.
  return (
    <dialog ref={ref} tabIndex={-1} className={`sheet ${tall ? 'sheet-tall' : ''}`} aria-labelledby={id} onClose={(e) => e.target === e.currentTarget && onClose()} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <Grip tall={tall} />
      {stage ? (
        <div className="relative -mx-5 -mt-5 mb-4 h-[252px] shrink-0 overflow-hidden">
          <h2 id={id} className="sr-only">{title}</h2>
          {stage}
          <div className="absolute inset-x-4 top-4 flex justify-between">{shut}{end}</div>
        </div>
      ) : (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={id} className="min-w-0 flex-1 text-[clamp(20px,6vw,24px)]! leading-[30px]!">{title}</h2>
          {end}
          {shut}
        </div>
      )}
      {children}
    </dialog>
  )
}

/** A small window in the middle, over a sheet that steps back: for one choice. It goes outside the form of that sheet. */
export function Popup({ icon, tint, title, note, onClose, children }: { icon: IconName; tint: string; title: string; note?: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  // Before the effects of what is inside, which may need its size.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    dialog.focus()
  }, [])
  usePullDown(ref)
  return (
    <dialog ref={ref} tabIndex={-1} className="popup" aria-labelledby={id} onClose={(e) => e.target === e.currentTarget && onClose()} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <Grip />
      <div className="grid gap-4 px-[18px] pt-5 pb-[18px]">
        <div className="flex items-center gap-3.5">
          <span className={`grid size-[54px] shrink-0 place-items-center rounded-[19px] ${tint}`}><Icon name={icon} size={28} /></span>
          <div className="min-w-0 flex-1">
            <h2 id={id} className="text-[22px]! leading-[27px]!">{title}</h2>
            {note && <p className="text-[16px] leading-[21px] font-bold text-soft">{note}</p>}
          </div>
        </div>
        {children}
      </div>
    </dialog>
  )
}
/** Closes the window or the sheet that a button is in. */
export const closeAround = (e: React.MouseEvent<HTMLElement>) => e.currentTarget.closest('dialog')?.close()

export const confirmDelete = (question: string) => confirm(`${question} Това не може да се върне.`)

/** What is wrong with the first field that can't be saved, in our words: the browser's own message does not always show in a sheet. */
function wrongField(form: HTMLFormElement) {
  const field = [...form.elements].find((el): el is HTMLInputElement => el instanceof HTMLInputElement && !el.validity.valid)
  if (!field) return null
  const label = `„${field.getAttribute('aria-label') ?? field.closest('label')?.querySelector('span')?.textContent ?? 'полето'}“`
  const { valueMissing, rangeOverflow } = field.validity
  const text = valueMissing ? `Попълни ${label}.` : rangeOverflow && field.type === 'date' ? `${label} е в бъдещето. Провери годината.` : `Провери ${label}.`
  return { field, text }
}

/** The big line for the name of a new pet or child. It is empty until someone writes, so after a try to save it turns red (`data-tried`). */
export function NameField(input: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input aria-label="Име" placeholder="Как се казва?" autoComplete="off" required maxLength={40} {...input} className="name-field" />
}

const Dots = () => <span aria-hidden className="hops">{[0, 1, 2].map((i) => <span key={i} style={{ animationDelay: `${i * 0.13}s` }} />)}</span>

/** Form in a sheet: blocks double submits, shows on its button that it is saving, marks what is not filled in and closes only when saving worked. */
export function SheetForm({ save, remove, label = 'Запиши', working, children }: { save: () => Promise<boolean>; label?: string; /** On the button while it saves. */ working?: React.ReactNode; remove?: () => Promise<boolean>; children: React.ReactNode }) {
  const { say } = useHomes()
  const busy = useRef(false)
  const [saving, setSaving] = useState(false)
  const [tried, setTried] = useState(false)
  const run = (el: HTMLElement, job: () => Promise<boolean>) => {
    if (busy.current) return
    busy.current = true
    setSaving(job === save)
    void job()
      .then((ok) => ok && el.closest('dialog')?.close())
      .finally(() => {
        busy.current = false
        setSaving(false)
      })
  }
  return (
    <form
      noValidate
      data-tried={tried || undefined}
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const wrong = wrongField(e.currentTarget)
        if (wrong) {
          setTried(true)
          say(wrong.text)
          return wrong.field.focus()
        }
        run(e.currentTarget, save)
      }}
    >
      {children}
      <button className="main-btn" aria-busy={saving}>{saving ? <><span className="sr-only">Записва се</span>{working ?? <Dots />}</> : label}</button>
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

export function AddButton({ label, onClick, place = 'float' }: { label: string; onClick: () => void; /** Over the page, or in its title. */ place?: 'float' | 'top' }) {
  const button = (
    <button aria-label={label} onClick={onClick} className={`press pointer-events-auto grid shrink-0 place-items-center bg-sun ${place === 'top' ? 'size-13 rounded-[18px]' : 'size-[60px] rounded-[22px]'} ${place === 'float' ? 'shadow-[0_6px_16px_rgb(18_48_43/0.24)]' : ''}`}>
      <Icon name="plus" size={30} weight={3} />
    </button>
  )
  if (place !== 'float') return button
  return (
    <div className="add-btn pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[520px] justify-end px-[18px]" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 94px)' }}>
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

/** The round tick of something to do: pale until it is done, then the check draws itself. It is not a button. */
export function Tick({ on = false, small = false }: { on?: boolean; small?: boolean }) {
  // What was done before it came on the screen does not celebrate.
  const [before] = useState(on)
  return (
    <span className={`tick ${small ? 'size-[30px]' : 'size-9'} ${on && !before ? 'tick-burst' : ''}`} data-on={on || undefined}>
      <svg aria-hidden width={small ? 17 : 20} height={small ? 17 : 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path pathLength={1} d="M5 12.5l5 5L19 7.5" /></svg>
    </span>
  )
}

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

/** The arrow at the top of a page: to where the page was opened from, or to `href` when it was opened first. */
export function BackLink({ href }: { href: string }) {
  const back = useBack(href)
  return <button type="button" aria-label="Назад" onClick={back?.go} className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></button>
}

/** An empty box in the place of something that is still loading. */
export const Loading = ({ className }: { className: string }) => <div role="status" aria-label="Зарежда се" className={className} />
