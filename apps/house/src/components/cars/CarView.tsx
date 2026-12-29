'use client'

import { useEffect, useState } from 'react'
import { CarPicture } from '@/components/cars/CarPicture'
import { useStore } from '@/lib/store'
import type { Car } from '@/lib/types'

/** The link to the photo of a car; the household's own one is private and needs a link that expires. */
function usePhotoUrl(photo: Car['photo']) {
  const { documentUrl } = useStore()
  const path = photo && 'path' in photo ? photo.path : null
  const [own, setOwn] = useState<{ path: string; url: string | null } | null>(null)
  useEffect(() => {
    if (path) void documentUrl(path).then((url) => setOwn({ path, url }))
  }, [path, documentUrl])
  if (photo && 'url' in photo) return photo.url
  return own?.path === path ? (own?.url ?? null) : null
}

/** The car on its photo, or the drawing of it when there is none or it does not load. */
export function CarView({ car, photoClass, drawingClass }: { car: Car; photoClass: string; drawingClass: string }) {
  const url = usePhotoUrl(car.photo)
  const [broken, setBroken] = useState<string | null>(null)
  if (!url || broken === url) return <CarPicture key={car.id} paint={car.paint} className={drawingClass} />
  // eslint-disable-next-line @next/next/no-img-element -- from Wikimedia Commons, or private with a link that expires
  return <img key={url} src={url} alt={car.name} onError={() => setBroken(url)} className={`car-photo absolute object-cover ${photoClass}`} />
}
