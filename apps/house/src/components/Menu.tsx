'use client'

import { useEffect, useRef, useState } from 'react'
import { useHold } from '@/lib/useHold'
import { Icon, type IconName } from '@/components/Icon'

type Props = {
  label: string
  /** The look and the content of the button. */
  className: string
  button: (open: boolean) => React.ReactNode
  /** Opens above the button instead of under it. */
  up?: boolean
  width: string
  children: (close: () => void) => React.ReactNode
}

/** A button at the right edge with a menu that drops from it. */
export function Menu({ label, className, button, up, width, children }: Props) {
  const [open, setOpen] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const close = () => setOpen(false)
  useEffect(() => {
    const el = list.current
    if (!open || !up || !el) return
    // On a scrolled page its top can be above the screen. Measured without the opening animation; 64 is for the status bar.
    const top = el.parentElement!.getBoundingClientRect().top - el.offsetHeight - 64
    if (top < 0) window.scrollBy(0, top)
  }, [open, up])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <div className="relative min-w-0 shrink">
      <button aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className={`${className} relative ${open ? 'z-40' : ''}`}>{button(open)}</button>
      {open && (
        <>
          <div aria-hidden onClick={close} className="fixed inset-0 z-30 bg-ink/20" />
          <div ref={list} role="group" aria-label={label} className={`menu absolute right-0 z-40 max-w-[calc(100vw-36px)] max-h-[calc(100dvh-210px)] overflow-y-auto rounded-[24px] bg-white p-2 shadow-[0_14px_36px_rgb(18_48_43/0.26)] ${up ? 'bottom-full mb-2 origin-bottom-right' : 'top-full mt-2 origin-top-right'}`} style={{ width }}>{children(close)}</div>
        </>
      )}
    </div>
  )
}

type ItemProps = { icon?: IconName; on?: boolean; end?: React.ReactNode; onClick: () => void; children: React.ReactNode }

export const MenuItem = ({ icon, on = false, end, onClick, children, className = '', ...hold }: ItemProps & React.ComponentProps<'button'>) => (
  <button {...hold} aria-current={on || undefined} onClick={onClick} className={`${className} press flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 text-left text-[17px] font-extrabold ${on ? 'bg-mist' : ''}`}>
    {icon && <Icon name={icon} size={22} className="shrink-0 text-pine" />}
    <span className="min-w-0 flex-1 break-words">{children}</span>
    {end}
  </button>
)
/** A choice that does something else when it is held. */
export function HoldItem({ onHold, ...item }: ItemProps & { onHold: () => void }) {
  return <MenuItem {...item} {...useHold(onHold)} className="select-none [-webkit-touch-callout:none]" />
}
export const MenuLine = () => <div className="mx-3 my-1.5 h-0.5 bg-ground" />
