'use client'

import { useEffect, useRef, useState } from 'react'

/** How far a row stays open, showing the button. */
const OPEN = 104

type Props = {
  onDelete: () => void
  /** `onDelete` only asks, so the row closes and stays. */
  asks?: boolean
  /** The side padding of the card around it, and the line over the row. */
  look?: { row: string; inside: string; line: string }
  children: React.ReactNode
}
const PRODUCT = { row: '-mx-4', inside: 'px-4', line: 'border-t-2 border-ground' }

/** A row of a list that is deleted with a swipe to the left: a short one shows the button, a long one deletes at once. */
export function SwipeRow({ onDelete, asks = false, look = PRODUCT, children }: Props) {
  const row = useRef<HTMLLIElement>(null)
  const start = useRef<{ x: number; y: number; from: number } | null>(null)
  const swiped = useRef(false)
  const [x, setX] = useState(0)
  const [moving, setMoving] = useState(false)
  const [gone, setGone] = useState(false)
  const resting = x !== 0 && !moving && !gone

  useEffect(() => {
    if (!resting) return
    const onDown = (e: PointerEvent) => !row.current?.contains(e.target as Node) && setX(0)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [resting])
  useEffect(() => {
    if (!gone) return
    const timer = setTimeout(onDelete, 200)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new onDelete on every draw must not start the wait again
  }, [gone])

  const drop = () => {
    if (!asks) return setGone(true)
    setX(0)
    onDelete()
  }
  const at = (e: React.PointerEvent) => Math.min(0, start.current!.from + e.clientX - start.current!.x)
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!start.current) return
    if (!moving) {
      const dx = Math.abs(e.clientX - start.current.x)
      const dy = Math.abs(e.clientY - start.current.y)
      // Up or down is scrolling.
      if (dy > 10 && dy >= dx) start.current = null
      if (dx < 10 || dy >= dx) return
      e.currentTarget.setPointerCapture(e.pointerId)
      swiped.current = true
      setMoving(true)
    }
    setX(at(e))
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (moving && start.current) {
      const end = at(e)
      if (end < -e.currentTarget.offsetWidth / 2) drop()
      else setX(end < -OPEN / 2 ? -OPEN : 0)
    }
    start.current = null
    setMoving(false)
  }
  const onCancel = () => {
    start.current = null
    setMoving(false)
    setX(0)
  }

  return (
    <li ref={row} className={`${look.row} grid transition-[grid-template-rows] duration-200 ${gone ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`}>
      <div className="relative min-h-0 overflow-hidden">
        {x !== 0 && (
          <button onClick={drop} className="absolute inset-0 flex items-center justify-end bg-late text-[17px] font-extrabold text-white">
            <span className="text-center" style={{ width: OPEN }}>Изтрий</span>
          </button>
        )}
        <div
          onPointerDown={(e) => {
            swiped.current = false
            if (e.isPrimary && e.button === 0) start.current = { x: e.clientX, y: e.clientY, from: x }
          }}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
          // The end of a swipe is not a tap, and a tap on an open row only closes it.
          onClickCapture={(e) => {
            if (!swiped.current && !x) return
            e.preventDefault()
            e.stopPropagation()
            if (!swiped.current) setX(0)
          }}
          className={`relative touch-pan-y bg-white ${look.inside} ${moving ? 'select-none [&_.press]:transform-none!' : 'transition-transform duration-200 ease-out'}`}
          style={{ transform: gone ? 'translateX(-100%)' : x ? `translateX(${x}px)` : undefined }}
        >
          <div className={look.line}>{children}</div>
        </div>
      </div>
    </li>
  )
}
