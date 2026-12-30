import type { CSSProperties } from 'react'
import { DRAWINGS } from '@/components/pets/drawings'
import { COATS } from '@/lib/pets'
import type { Pet, PetKind } from '@/lib/types'

/** Where the head begins, for the tiles that show only the upper part. */
const TOP: Record<PetKind, number> = { dog: 34, cat: 8, bunny: -22, hamster: 34, guinea: 38, ferret: 28, parrot: -18, canary: 16, fish: 36, turtle: 66, lizard: 4, snake: 12, hedgehog: 36, chicken: -6, duck: -10, goat: -4, horse: -4, other: 34 }
const IN_THE_AIR: PetKind[] = ['fish', 'parrot', 'canary', 'other']

/** The drawing of a pet in its colour, with the movement of its kind (`pet-` in globals.css). `late` is where in the movement it starts, in seconds. */
export function PetPicture({ kind, coat, className, tile, late }: Pick<Pet, 'kind' | 'coat'> & { className: string; tile?: boolean; late?: number }) {
  const { hex, dark } = COATS[coat]
  return (
    <svg aria-hidden viewBox={tile ? `-4 ${TOP[kind]} 208 178` : '0 -24 200 244'} className={`pet pet-${kind} ${className}`} style={{ '--late': `${-(late ?? 0)}s` } as CSSProperties}>
      {!IN_THE_AIR.includes(kind) && <ellipse cx="102" cy="213" rx="72" ry="7" fill="#12302b" opacity="0.16" />}
      <g className="pet-body" dangerouslySetInnerHTML={{ __html: DRAWINGS[kind](hex, dark) }} />
    </svg>
  )
}
