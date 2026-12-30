import { askAi } from './ai'
import { shrink } from './files'
import type { PetReading } from './petPaper'

const PROBLEMS = { photo: 'Тази снимка не става. Снимай с телефона или избери JPG.' }
const UNREAD = 'Не успях да го прочета. Опитай пак, по-отблизо и на светло.'

/** Sends photos of the passport of a pet to be read. Gives what they say, or what to tell the person. */
export async function readPet(photos: File[]): Promise<PetReading | string> {
  const body = new FormData()
  for (const photo of await Promise.all(photos.map(shrink))) body.append('photo', photo)
  const reading = await askAi<PetReading>('read-pet', body, UNREAD, PROBLEMS)
  if (typeof reading === 'string') return reading
  return reading.is_pet_paper ? reading : 'Това не ми прилича на паспорт на животно. Пробвай с друга снимка.'
}
