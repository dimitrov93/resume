'use client'

import { useEffect, useState } from 'react'
import { CarPicture } from '@/components/cars/CarPicture'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { Loading, Sheet } from '@/components/ui'
import { findCarPhotos } from '@/lib/findPhotos'
import { shrink } from '@/lib/files'
import { useStore } from '@/lib/store'
import type { Car, CarPhoto, WebPhoto } from '@/lib/types'

/** A photo of the car itself, a free one of the model, or the drawing. */
export function PhotoSheet({ car, onClose }: { car: Car; onClose: () => void }) {
  const { edit, putDocument, dropDocument, say } = useStore()
  const [found, setFound] = useState<WebPhoto[] | null | 'loading'>('loading')
  const [busy, setBusy] = useState(false)
  const { info, paint } = car
  useEffect(() => {
    void findCarPhotos({ info, paint }).then((f) => setFound(f && f.photos))
  }, [info, paint])

  const choose = async (photo: CarPhoto) => {
    if (busy) return
    setBusy(true)
    const old = car.photo
    if (await edit('cars', car.id, { photo })) {
      if (old && 'path' in old) void dropDocument(old.path)
      onClose()
    } else setBusy(false)
  }
  const upload = async ([file]: File[]) => {
    setBusy(true)
    const small = await shrink(file)
    const path = await putDocument(small, small.type)
    setBusy(false)
    if (path) await choose({ path })
    else say('Снимката не се качи. Опитай пак.')
  }
  const chosen = car.photo && 'url' in car.photo ? car.photo.url : null

  return (
    <Sheet title="Снимка на колата" onClose={onClose}>
      {busy ? <p className="grid h-[56px] place-items-center font-extrabold text-pine" role="status">Записвам…</p> : <PhotoPick label="Снимай твоята кола" className="main-btn" onPick={(files) => void upload(files)} />}
      <h3 className="mt-5 mb-2 font-extrabold">Или избери готова</h3>
      {found === 'loading' && <p role="status" className="note mb-2">Подбирам най-хубавите…</p>}
      <div className="grid grid-cols-2 gap-2.5">
        {found === 'loading' && [0, 1, 2].map((i) => <Loading key={i} className="aspect-[3/2] rounded-[18px] bg-line" />)}
        {Array.isArray(found) && found.map((p, i) => (
          <button key={p.url} aria-label={`Снимка ${i + 1}`} aria-pressed={p.url === chosen} onClick={() => void choose({ ...p, mine: true })} className="press aspect-[3/2] overflow-hidden rounded-[18px] bg-line aria-pressed:outline-4 aria-pressed:outline-sun">
            {/* eslint-disable-next-line @next/next/no-img-element -- from Wikimedia Commons */}
            <img src={p.url} alt="" loading="lazy" className="size-full object-cover" />
          </button>
        ))}
        <button aria-label="Рисунката" onClick={() => void choose({ drawn: true })} className="press relative aspect-[3/2] overflow-hidden rounded-[18px] bg-pine">
          <CarPicture paint={car.paint} className="inset-x-3 bottom-5" />
        </button>
      </div>
      {found === null && <p className="note mt-3">Готовите снимки не се заредиха. Опитай пак след малко.</p>}
      {Array.isArray(found) && !found.length && <p className="note mt-3">{car.info ? 'Няма готова снимка за този модел.' : 'Впиши модела на колата, за да намеря снимки.'}</p>}
      <p className="note mt-3">Готовите снимки са на същия модел, от Wikimedia Commons. AI ги подрежда по поколение, цвят и кадър.</p>
    </Sheet>
  )
}
