'use client'

import { useState, type CSSProperties } from 'react'
import { PetPicture } from '@/components/pets/PetPicture'
import type { Pet } from '@/lib/types'

/** The drawing of a pet that jumps with hearts around it when it is touched. */
export function Petting({ kind, coat, className }: Pick<Pet, 'kind' | 'coat'> & { className: string }) {
  const [times, setTimes] = useState(0)
  return (
    <button type="button" aria-label="Погали" onClick={() => setTimes(times + 1)} className={className}>
      <span key={times} className={`block h-full ${times ? 'pet-joy' : ''}`}><PetPicture kind={kind} coat={coat} className="h-full" /></span>
      {times > 0 && [-2, -1, 0, 1, 2].map((i) => (
        <svg key={`${times} ${i}`} aria-hidden viewBox="0 0 24 24" className="pet-heart" style={{ left: `${42 + i * 13}%`, '--x': `${i * 26}px`, '--turn': `${i * 12}deg`, animationDelay: `${(i + 2) * 70}ms` } as CSSProperties}>
          <path d="M12 21C5 15 2 11.5 2 7.5A5.3 5.3 0 0 1 12 5a5.3 5.3 0 0 1 10 2.5c0 4-3 7.5-10 13.5z" />
        </svg>
      ))}
    </button>
  )
}
