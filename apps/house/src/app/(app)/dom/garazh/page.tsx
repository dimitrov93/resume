'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { CarCard } from '@/components/cars/CarCard'
import { CarDetails } from '@/components/cars/CarDetails'
import { CarPicture } from '@/components/cars/CarPicture'
import { CarSheet } from '@/components/cars/CarSheets'
import { BackLink } from '@/components/ui'
import { carUrl } from '@/lib/cars'
import { useStore } from '@/lib/store'

/** All the cars, or one of them with `?kola=`. */
function Garage() {
  const { cars } = useStore().data
  const router = useRouter()
  const picked = useSearchParams().get('kola')
  const [adding, setAdding] = useState(false)
  const car = cars.find((c) => c.id === picked)
  if (car) return <CarDetails key={car.id} car={car} />
  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href="/dom" label="Към дома" />
        <h1>Гараж</h1>
      </div>
      {cars.length ? (
        <ul className="mt-4 grid gap-4">
          {cars.map((c) => <li key={c.id}><CarCard car={c} ready={!adding} /></li>)}
        </ul>
      ) : (
        <>
          <div className="relative mt-4 h-[200px] overflow-hidden rounded-[24px] bg-pine">
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-9 bg-ink" />
            <CarPicture paint="red" className="bottom-3 left-1/2 w-[280px] -translate-x-1/2" />
          </div>
          <p className="mt-4 text-center">Гаражът е празен. Добави първата кола и ще следя сроковете ѝ.</p>
        </>
      )}
      <div className="foot"><button className="main-btn" onClick={() => setAdding(true)}>Добави кола</button></div>
      {adding && <CarSheet onClose={() => setAdding(false)} onAdded={(id) => router.push(carUrl(id))} />}
    </main>
  )
}

export default function GaragePage() {
  return (
    <Suspense>
      <Garage />
    </Suspense>
  )
}
