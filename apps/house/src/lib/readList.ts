import { askAi } from './ai'
import { GROUPS } from './catalog'
import type { Heard } from './wish'

const UNREAD = 'Не успях да го разбера. Опитай пак с други думи.'
const PLAIN = GROUPS.flatMap((g) => g.basics)
export const MAX_TEXT = 2000

/** Sends what was said or written to be understood. Gives the products, or what to tell the person. `lists` are the names of the lists. */
export async function readList(said: File | string, lists: string[]): Promise<Heard | string> {
  const body = new FormData()
  body.append(typeof said === 'string' ? 'text' : 'voice', said)
  PLAIN.forEach((name) => body.append('plain', name))
  lists.forEach((name) => body.append('list', name))
  const heard = await askAi<Heard>('read-list', body, UNREAD)
  if (typeof heard === 'string') return heard
  const items = heard.items.filter((i) => i.name.trim())
  // A new list can be made empty.
  if (items.length || (heard.make && heard.list?.trim())) return { ...heard, items }
  return heard.heard.trim() ? `Чух „${heard.heard.trim().slice(0, 120)}“, но няма продукти в това. Кажи какво да купим.` : 'Не чух нищо. Опитай пак, по-близо до телефона.'
}
