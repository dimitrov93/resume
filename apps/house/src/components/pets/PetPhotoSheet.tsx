'use client'

import { useState } from 'react'
import { PetPicture } from '@/components/pets/PetPicture'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { Sheet } from '@/components/ui'
import { shrink } from '@/lib/files'
import { useStore } from '@/lib/store'
import type { Pet } from '@/lib/types'

/** The household's own photo of the pet, or the drawing. */
export function PetPhotoSheet({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { edit, putDocument, dropDocument, say } = useStore()
  const [busy, setBusy] = useState(false)
  const choose = async (photo: Pet['photo']) => {
    setBusy(true)
    const old = pet.photo
    if (!(await edit('pets', pet.id, { photo }))) return setBusy(false)
    if (old) void dropDocument(old.path)
    onClose()
  }
  const upload = async ([file]: File[]) => {
    setBusy(true)
    const small = await shrink(file)
    const path = await putDocument(small, small.type)
    if (path) return choose({ path })
    setBusy(false)
    say('Снимката не се качи. Опитай пак.')
  }
  return (
    <Sheet title="Снимка" onClose={onClose}>
      {busy ? <p role="status" className="grid h-[56px] place-items-center font-extrabold text-pine">Записвам…</p> : <PhotoPick label="Снимай или избери" className="main-btn" onPick={(files) => void upload(files)} />}
      {pet.photo && !busy && (
        <button onClick={() => void choose(null)} className="soft-btn mt-3 flex h-[76px] w-full items-center justify-center gap-3"><PetPicture kind={pet.kind} coat={pet.coat} className="h-[64px]" />Върни рисунката</button>
      )}
    </Sheet>
  )
}
