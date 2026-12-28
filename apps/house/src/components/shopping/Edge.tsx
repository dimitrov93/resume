'use client'

import { useEffect, useRef } from 'react'

/** An empty line at the end of a list. Tells when it comes near the screen, so the rest can load before anybody sees it. */
export function Edge({ onNear }: { onNear: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(onNear)
  useEffect(() => { latest.current = onNear })
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && latest.current(), { rootMargin: '600px' })
    seen.observe(ref.current!)
    return () => seen.disconnect()
  }, [])
  return <div ref={ref} aria-hidden className="h-px" />
}
