'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { PetCard } from '@/components/pets/PetCard'
import { PetDetails } from '@/components/pets/PetDetails'
import { PetSheet } from '@/components/pets/PetSheet'
import { PetView } from '@/components/pets/PetView'
import { BackLink } from '@/components/ui'
import { petUrl } from '@/lib/pets'
import { useStore } from '@/lib/store'

/** All the pets, or one of them with `?koi=`. */
function Pets() {
  const { pets } = useStore().data
  const router = useRouter()
  const picked = useSearchParams().get('koi')
  const [adding, setAdding] = useState(false)
  const pet = pets.find((p) => p.id === picked)
  if (pet) return <PetDetails key={pet.id} pet={pet} />
  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href="/dom" />
        <h1>Любимци</h1>
      </div>
      {pets.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-4">
          {pets.map((p) => <li key={p.id}><PetCard pet={p} /></li>)}
        </ul>
      ) : (
        <>
          <div className="relative mt-4 h-[240px] overflow-hidden rounded-[24px]"><PetView pet={{ name: '', kind: 'dog', coat: 'ginger', photo: null }} drawingClass="bottom-2 h-[180px]" /></div>
          <p className="mt-4 text-center">Още няма никой тук. Добави куче, котка или друго животно и ще помня ваксините, капките и хапчетата.</p>
        </>
      )}
      <div className="foot"><button className="main-btn" onClick={() => setAdding(true)}>Добави любимец</button></div>
      {adding && <PetSheet onClose={() => setAdding(false)} onAdded={(id) => { setAdding(false); router.push(petUrl(id)) }} />}
    </main>
  )
}

export default function PetsPage() {
  return (
    <Suspense>
      <Pets />
    </Suspense>
  )
}
