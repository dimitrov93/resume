import { askAi } from './ai'
import { knownCar, toVinCar, vinYear, type VinCar, type VinReading } from './vin'

const UNREAD = 'Не успях да разчета този VIN. Попълни колата на ръка или снимай талона.'

/** The car from the VIN alone, at once and without the internet; null when its code is not known. */
export const carOf = (vin: string): VinCar | null => {
  const car = knownCar(vin)
  return car && toVinCar({ ...car, engines: [] }, vin)
}

/** Asks for the engines, and for the car itself when its code is not known. Only the beginning of the VIN is sent: the end is the number of this very car. */
export async function readVin(vin: string): Promise<VinCar | string> {
  const car = knownCar(vin)
  const body = new FormData()
  body.append('start', vin.slice(0, 11))
  body.append('year', String(vinYear(vin) ?? ''))
  if (car) body.append('car', [car.make, car.model, car.generation].filter(Boolean).join(' '))
  const reading = await askAi<VinReading>('read-vin', body, UNREAD)
  return typeof reading === 'string' ? reading : (toVinCar({ ...reading, ...car }, vin) ?? UNREAD)
}
