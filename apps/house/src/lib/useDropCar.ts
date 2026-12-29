'use client'

import { useStore } from './store'
import type { Car } from './types'

/** Longer than the toast that can bring the car back. */
const KEEP_PHOTO = 8000

/** Deletes a car with what was done on it; the toast brings both back. */
export function useDropCar() {
  const { data, add, addMany, remove, dropDocument, say } = useStore()
  return async (car: Car) => {
    const log = data.car_log.filter((l) => l.car_id === car.id)
    if (!(await remove('cars', car.id))) return
    const { photo } = car
    const timer = photo && 'path' in photo ? setTimeout(() => void dropDocument(photo.path), KEEP_PHOTO) : undefined
    say(`Изтрита: ${car.name}`, async () => {
      clearTimeout(timer)
      if ((await add('cars', car)) && log.length) void addMany('car_log', log)
    })
  }
}
