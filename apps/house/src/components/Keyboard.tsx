'use client'

import { useEffect } from 'react'

const TEXT = 'input:not([type=checkbox], [type=radio], [type=file], [type=date]), textarea'
/** The field that has the phone keyboard open; forms in a sheet are above everything and stay as they are. */
const typingIn = (el: Element | null) => (el instanceof HTMLElement && el.matches(TEXT) && !el.closest('dialog') ? el : null)

/**
 * On iPhone an open keyboard pushes everything fixed or sticky out of place while the page scrolls.
 * So scrolling closes the keyboard, and what sits at the bottom hides while someone types.
 */
export function Keyboard() {
  useEffect(() => {
    if (!matchMedia('(pointer: coarse)').matches) return
    const root = document.documentElement
    let startY = 0
    const mark = () => root.toggleAttribute('data-typing', !!typingIn(document.activeElement))
    const onFocusOut = () => setTimeout(mark) // the next field gets the focus a moment later
    const onStart = (e: TouchEvent) => (startY = e.touches[0].clientY)
    const onMove = (e: TouchEvent) => {
      const field = typingIn(document.activeElement)
      // A few pixels are a shaky tap, and a move inside the field moves its cursor.
      if (field && e.target !== field && Math.abs(e.touches[0].clientY - startY) > 8) field.blur()
    }
    document.addEventListener('focusin', mark)
    document.addEventListener('focusout', onFocusOut)
    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    return () => {
      root.removeAttribute('data-typing')
      document.removeEventListener('focusin', mark)
      document.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
    }
  }, [])
  return null
}
