'use client'

import { useEffect, useState } from 'react'
import { PetPicture } from '@/components/pets/PetPicture'
import { Petting } from '@/components/pets/Petting'
import { Place } from '@/components/pets/Places'
import { PETS } from '@/lib/pets'
import { useStore } from '@/lib/store'
import type { Pet } from '@/lib/types'

/** Fills its box with the photo of the pet, or with the drawing of it when there is none or it does not load. */
export function PetView({ pet, drawingClass, petting }: { pet: Pick<Pet, 'name' | 'kind' | 'coat' | 'photo'>; drawingClass: string; /** The drawing answers to a touch. */ petting?: boolean }) {
  const { documentUrl } = useStore()
  const path = pet.photo?.path
  const [photo, setPhoto] = useState<{ path: string; url: string | null } | null>(null)
  useEffect(() => {
    if (path) void documentUrl(path).then((url) => setPhoto({ path, url }))
  }, [path, documentUrl])
  if (path && photo?.path === path && photo.url)
    // eslint-disable-next-line @next/next/no-img-element -- private, with a link that expires
    return <img src={photo.url} alt={pet.name} onError={() => setPhoto({ path, url: null })} className="car-photo absolute inset-0 size-full object-cover" />
  const Drawing = petting ? Petting : PetPicture
  return (
    <>
      <Place of={PETS[pet.kind].place} />
      <Drawing kind={pet.kind} coat={pet.coat} className={`absolute left-1/2 -translate-x-1/2 ${drawingClass}`} />
    </>
  )
}
