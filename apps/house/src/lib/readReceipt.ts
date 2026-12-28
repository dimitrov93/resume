import { askAi } from './ai'
import { toReceipt, type Reading, type Receipt } from './receipt'

const PROBLEMS = { photo: 'Тази снимка не става. Снимай бележката с телефона или избери JPG.' }
const UNREAD = 'Не успях да я прочета. Опитай пак или снимай по-отблизо, на светло.'

/** Sends the photos to be read. Gives the receipt, or what to tell the person. */
export async function readReceipt(photos: File[]): Promise<Receipt | string> {
  const body = new FormData()
  photos.forEach((p) => body.append('photo', p))
  const reading = await askAi<Reading>('read-receipt', body, UNREAD, PROBLEMS)
  if (typeof reading === 'string') return reading
  if (!reading.is_receipt) return 'Това не ми прилича на касова бележка. Пробвай с друга снимка.'
  const receipt = toReceipt(reading)
  return receipt.lines.length ? receipt : UNREAD
}
