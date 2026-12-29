'use client'

import { useState } from 'react'
import { CarSheet } from '@/components/cars/CarSheets'
import { PhotoSheet } from '@/components/cars/PhotoSheet'
import { MenuItem } from '@/components/Menu'
import { Sheet } from '@/components/ui'
import { useStore } from '@/lib/store'
import type { Car } from '@/lib/types'
import { useDropCar } from '@/lib/useDropCar'

/** What can be done with a car without opening it: changing it, its photo, or deleting it. */
export function CarActions({ car, onClose }: { car: Car; onClose: () => void }) {
  const { data } = useStore()
  const dropCar = useDropCar()
  const [step, setStep] = useState<'menu' | 'edit' | 'photo' | 'drop'>('menu')
  if (step === 'edit') return <CarSheet car={car} onClose={onClose} />
  if (step === 'photo') return <PhotoSheet car={car} onClose={onClose} />
  if (step === 'menu') {
    return (
      <Sheet key="menu" title={car.name} onClose={onClose}>
        <div className="-mx-3">
          <MenuItem icon="pencil" onClick={() => setStep('edit')}>Промени данните</MenuItem>
          <MenuItem icon="camera" onClick={() => setStep('photo')}>Смени снимката</MenuItem>
          <MenuItem icon="trash" className="text-late [&_svg]:text-late" onClick={() => setStep('drop')}>Изтрий колата</MenuItem>
        </div>
      </Sheet>
    )
  }
  const done = data.car_log.filter((l) => l.car_id === car.id).length
  const close = (e: React.MouseEvent) => (e.currentTarget as HTMLElement).closest('dialog')?.close()
  return (
    <Sheet key="drop" title={`Изтриване на „${car.name}“?`} onClose={onClose}>
      <p>{done ? `Изтриват се и данните ѝ, сроковете и всичко записано в „Какво е правено“ (${done}).` : 'Изтриват се и данните ѝ, и сроковете.'}</p>
      <div className="mt-5 flex gap-2.5">
        <button onClick={close} className="soft-btn h-14 flex-1 text-[18px]">Отказ</button>
        <button onClick={(e) => { void dropCar(car); close(e) }} className="press h-14 flex-1 rounded-[20px] bg-late text-[18px] font-black text-white">Изтрий</button>
      </div>
    </Sheet>
  )
}
