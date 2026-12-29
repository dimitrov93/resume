import { askAi } from './ai'
import type { CarReading } from './carPaper'
import { shrink } from './files'

const PROBLEMS = { photo: 'Тази снимка не става. Снимай с телефона или избери JPG.' }
const UNREAD = 'Не успях да го прочета. Опитай пак, по-отблизо и на светло.'

/** Sends photos of the papers of a car to be read. Gives what they say, or what to tell the person. */
export async function readCar(photos: File[]): Promise<CarReading | string> {
  const body = new FormData()
  for (const photo of await Promise.all(photos.map(shrink))) body.append('photo', photo)
  const reading = await askAi<CarReading>('read-car', body, UNREAD, PROBLEMS)
  if (typeof reading === 'string') return reading
  return reading.is_car_paper ? reading : 'Това не ми прилича на документ за кола. Пробвай с друга снимка.'
}
