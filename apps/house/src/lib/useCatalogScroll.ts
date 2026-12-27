'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * The products are below the chosen ones, so adding one makes the part above longer.
 * This keeps the product under the finger, and tells when the chosen ones are out of view.
 */
export function useCatalogScroll() {
  const catalog = useRef<HTMLDivElement>(null)
  const top = useRef<number | null>(null)
  const tapped = useRef(false)
  const [deep, setDeep] = useState(false)

  useLayoutEffect(() => {
    const now = catalog.current?.offsetTop ?? null
    if (tapped.current && top.current !== null && now !== null && now !== top.current) window.scrollBy(0, now - top.current)
    top.current = now
  })
  useEffect(() => {
    const onScroll = () => setDeep(!!catalog.current && catalog.current.getBoundingClientRect().top < window.innerHeight * 0.35)
    const onTap = (e: PointerEvent) => (tapped.current = !!catalog.current?.contains(e.target as Node))
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerdown', onTap, true)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('pointerdown', onTap, true)
    }
  }, [])
  const toTop = (smooth = false) => {
    tapped.current = false
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' })
  }
  return { catalog, deep, toTop }
}
