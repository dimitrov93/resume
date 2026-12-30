'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { PetActions } from '@/components/pets/PetActions'
import { PetView } from '@/components/pets/PetView'
import { CARE, aboutPet, careOf, dueTone, kilos, petUrl, weightsOf, whenDue } from '@/lib/pets'
import { useStore } from '@/lib/store'
import type { Pet } from '@/lib/types'
import { useHold } from '@/lib/useHold'

const TONES = { late: 'text-coral-ink', soon: 'text-honey-ink', ok: 'text-leaf-ink' }

/** A pet in the list, with the next of each kind of care. Holding it (or its dots, for a mouse) shows what can be done with it. */
export function PetCard({ pet }: { pet: Pet }) {
  const { data } = useStore()
  const [menu, setMenu] = useState(false)
  const hold = useHold(() => setMenu(true))
  const kg = weightsOf(data, pet.id).at(-1)?.kg
  const next = careOf(data, pet.id).filter((c, i, all) => all.findIndex((o) => o.kind === c.kind) === i).slice(0, 3)
  return (
    <div className="relative">
      <Link href={petUrl(pet.id)} draggable={false} {...hold} className="press card block overflow-hidden select-none [-webkit-touch-callout:none]">
        <span className="relative block h-[176px] overflow-hidden bg-mist"><PetView pet={pet} drawingClass="bottom-1.5 h-[142px]" /></span>
        <span className="block px-4 pt-3 pb-3">
          <span className="block truncate text-[22px] leading-7 font-black">{pet.name}</span>
          <span className="note block truncate">{[aboutPet(pet), kg && `${kilos(kg)} кг`].filter(Boolean).join(' · ')}</span>
        </span>
        {next.length > 0 && (
          <span className="flex divide-x-2 divide-line border-t-2 border-line py-2.5">
            {next.map((c) => (
              <span key={c.id} className="min-w-0 flex-1 px-1 text-center">
                <span className="note block truncate">{CARE[c.kind].label}</span>
                <span className={`block font-black ${TONES[dueTone(c.due)]}`}>{whenDue(c.due)}</span>
              </span>
            ))}
          </span>
        )}
      </Link>
      <button aria-label={`Още за ${pet.name}`} aria-haspopup="dialog" onClick={() => setMenu(true)} className="press absolute top-3 right-3 grid size-11 place-items-center rounded-2xl bg-white text-pine"><Icon name="dots" weight={3.4} /></button>
      {menu && <PetActions pet={pet} onClose={() => setMenu(false)} />}
    </div>
  )
}
