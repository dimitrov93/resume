'use client'

import { useEffect, useRef } from 'react'

/** How long a finger stays before it counts as holding. */
const HOLD = 450

/** Handlers for a button that does something else when it is held (or clicked with the right button). */
export function useHold(onHold: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const from = useRef({ x: 0, y: 0 })
  const held = useRef(false)
  const stop = () => clearTimeout(timer.current)
  const hold = () => {
    stop()
    if (held.current) return
    held.current = true
    onHold()
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return {
    onPointerDown: (e: React.PointerEvent) => {
      held.current = false
      stop()
      if (!e.isPrimary || e.button !== 0) return
      from.current = { x: e.clientX, y: e.clientY }
      timer.current = setTimeout(hold, HOLD)
    },
    // A finger that moves is scrolling.
    onPointerMove: (e: React.PointerEvent) => {
      if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 10) stop()
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    // Android sends this for a held finger, a computer for the right button.
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault()
      hold()
    },
    // Lifting the finger must not tap what has opened under it, nor the button itself.
    onTouchEnd: (e: React.TouchEvent) => {
      if (held.current && e.cancelable) e.preventDefault()
    },
    onClickCapture: (e: React.MouseEvent) => {
      // A click from the keyboard has no pointer before it.
      if (!held.current || !e.detail) return
      e.preventDefault()
      e.stopPropagation()
    },
  }
}
