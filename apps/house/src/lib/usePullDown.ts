'use client'

import { useEffect, type RefObject } from 'react'

/** How far a finger goes before it is known where. iPhone starts to scroll at about 10. */
const SLOP = 4
/** It closes when it is pulled this far, or a shorter way but fast. */
const FAR = 120
const FAST = 0.4
const SHORT = 24
const LEAVES = 200

/** Whether something between the finger and the dialog scrolls by itself, like the wheel of the hours. */
function scrollsInside(el: Element | null, dialog: Element) {
  for (; el && el !== dialog; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true
  }
  return false
}

/**
 * Closes a dialog when a finger pulls it down. When what is in it is scrolled, the finger first scrolls it back to the top.
 * `--pull` goes from 0 to 1 and takes away the dark behind it (globals.css).
 */
export function usePullDown(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current!
    let from: { x: number; y: number } | null = null
    let pulls = false
    let y = 0
    let speed = 0
    let last = { y: 0, t: 0 }
    let leaving = false

    const place = (to: number) => {
      y = to
      dialog.style.translate = to ? `0 ${to}px` : ''
      dialog.style.setProperty('--pull', String(Math.min(1, to / dialog.offsetHeight)))
    }
    const onStart = (e: TouchEvent) => {
      // A second finger is not a pull; a dialog that is open over this one has its own.
      if (pulls) return onEnd()
      from = null
      const target = e.target as Element
      if (leaving || e.touches.length > 1 || target === dialog || target.closest('dialog') !== dialog) return
      // In a field that is being written in, the finger moves the cursor.
      if ((target === document.activeElement && target.matches('input, textarea')) || target.matches('input[type=range]') || scrollsInside(target, dialog)) return
      from = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
    const onMove = (e: TouchEvent) => {
      if (!from) return
      const { clientX, clientY } = e.touches[0]
      const down = clientY - from.y
      if (!pulls) {
        const aside = Math.abs(clientX - from.x)
        if (Math.max(Math.abs(down), aside) < SLOP) return
        if (down <= aside || dialog.scrollTop > 0 || !e.cancelable) return void (from = null)
        pulls = true
        from.y += SLOP
        speed = 0
        last = { y: clientY, t: e.timeStamp }
        if (document.activeElement instanceof HTMLElement && document.activeElement.matches('input, textarea')) document.activeElement.blur()
      }
      e.preventDefault()
      const passed = e.timeStamp - last.t
      if (passed > 0) speed = 0.4 * speed + (0.6 * (clientY - last.y)) / passed
      last = { y: clientY, t: e.timeStamp }
      place(Math.max(0, clientY - from.y))
    }
    const settle = (close: boolean) => {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const to = close ? innerHeight - dialog.getBoundingClientRect().top + y : 0
      const pull = dialog.style.getPropertyValue('--pull')
      const start = y
      if (!close) place(0)
      else dialog.style.setProperty('--pull', '1')
      const moved = dialog.animate([{ translate: `0 ${start}px` }, { translate: `0 ${to}px` }], { duration: still ? 0 : close ? LEAVES : 280, easing: close ? 'ease-out' : 'cubic-bezier(0.2, 0.9, 0.3, 1.1)', fill: close ? 'forwards' : 'none' })
      if (!close) return
      leaving = true
      if (!still) dialog.animate([{ opacity: 1 - Number(pull) }, { opacity: 0 }], { duration: LEAVES, pseudoElement: '::backdrop' })
      moved.onfinish = () => dialog.close()
    }
    const onEnd = (e?: TouchEvent) => {
      from = null
      if (!pulls) return
      pulls = false
      // A finger that stopped before it was lifted has no speed any more.
      const fast = !!e && e.timeStamp - last.t < 80 && speed > FAST && y > SHORT
      settle(e?.type === 'touchend' && (fast || y > Math.min(FAR, dialog.offsetHeight / 3)) && speed > -FAST)
    }
    dialog.addEventListener('touchstart', onStart, { passive: true })
    dialog.addEventListener('touchmove', onMove, { passive: false })
    dialog.addEventListener('touchend', onEnd)
    dialog.addEventListener('touchcancel', onEnd)
    return () => {
      dialog.removeEventListener('touchstart', onStart)
      dialog.removeEventListener('touchmove', onMove)
      dialog.removeEventListener('touchend', onEnd)
      dialog.removeEventListener('touchcancel', onEnd)
    }
  }, [ref])
}
