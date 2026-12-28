import { FunctionsHttpError } from '@supabase/supabase-js'
import { toReceipt, type Reading, type Receipt } from './receipt'
import { supabase } from './supabase'

const PROBLEMS: Record<string, string> = {
  photo: 'Тази снимка не става. Снимай бележката с телефона или избери JPG.',
  busy: 'В момента има много заявки. Опитай пак след минута.',
  used: 'Безплатните четения за днес свършиха. В „Профил“ пише кога има нови.',
  off: 'Четенето е спряно: липсва ключ за AI услугата.',
  forbidden: 'Нямаш достъп. Излез от профила и влез пак.',
}
const UNREAD = 'Не успях да я прочета. Опитай пак или снимай по-отблизо, на светло.'

/** Sends the photos to be read. Gives the receipt, or what to tell the person. */
export async function readReceipt(photos: File[]): Promise<Receipt | string> {
  const body = new FormData()
  photos.forEach((p) => body.append('photo', p))
  const { data, error } = await supabase.functions.invoke<Reading>('read-receipt', { body })
  if (error instanceof FunctionsHttpError) {
    const { code } = await (error.context as Response).json().catch(() => ({ code: '' }))
    return PROBLEMS[code] ?? UNREAD
  }
  if (error || !data) return 'Няма връзка. Провери интернета и опитай пак.'
  if (!data.is_receipt) return 'Това не ми прилича на касова бележка. Пробвай с друга снимка.'
  const receipt = toReceipt(data)
  return receipt.lines.length ? receipt : UNREAD
}
