'use client'

import { useState } from 'react'
import { MenuItem } from '@/components/Menu'
import { PetPhotoSheet } from '@/components/pets/PetPhotoSheet'
import { PetSheet } from '@/components/pets/PetSheet'
import { Sheet } from '@/components/ui'
import type { Pet } from '@/lib/types'
import { usePets } from '@/lib/usePets'

/** What can be done with a pet without opening it. */
export function PetActions({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { dropPet } = usePets()
  const [step, setStep] = useState<'menu' | 'edit' | 'photo' | 'drop'>('menu')
  if (step === 'edit') return <PetSheet pet={pet} onClose={onClose} />
  if (step === 'photo') return <PetPhotoSheet pet={pet} onClose={onClose} />
  if (step === 'menu') {
    return (
      <Sheet key="menu" title={pet.name} onClose={onClose}>
        <div className="-mx-3">
          <MenuItem icon="pencil" onClick={() => setStep('edit')}>Промени данните</MenuItem>
          <MenuItem icon="camera" onClick={() => setStep('photo')}>Смени снимката</MenuItem>
          <MenuItem icon="trash" className="text-late [&_svg]:text-late" onClick={() => setStep('drop')}>Изтрий</MenuItem>
        </div>
      </Sheet>
    )
  }
  const close = (e: React.MouseEvent) => (e.currentTarget as HTMLElement).closest('dialog')?.close()
  return (
    <Sheet key="drop" title={`Изтриване на „${pet.name}“?`} onClose={onClose}>
      <p>Изтриват се и сроковете, лекарствата, килограмите и историята.</p>
      <div className="mt-5 flex gap-2.5">
        <button onClick={close} className="soft-btn h-14 flex-1 text-[18px]">Отказ</button>
        <button onClick={(e) => { void dropPet(pet); close(e) }} className="press h-14 flex-1 rounded-[20px] bg-late text-[18px] font-black text-white">Изтрий</button>
      </div>
    </Sheet>
  )
}
