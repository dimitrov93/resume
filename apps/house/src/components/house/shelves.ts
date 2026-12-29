import type { IconName } from '@/components/Icon'
import type { Shelf } from '@/lib/types'

export type ShelfId = Shelf | 'documents'
export const SHELVES: Record<ShelfId, { label: string; icon: IconName; tint: string; empty: string; hint: string }> = {
  sizes: { label: 'Размери и кодове', icon: 'ruler', tint: 'bg-honey-tint text-honey-ink', empty: 'Код на боята, филтри, крушки: всичко, което се забравя в магазина.', hint: 'например боя в коридора' },
  people: { label: 'Майстори', icon: 'phone', tint: 'bg-leaf-tint text-leaf-ink', empty: 'Запишете кой за какво се търси, с телефон.', hint: 'например Иван' },
  documents: { label: 'Документи', icon: 'file', tint: 'bg-sky-tint text-sky-ink', empty: 'Снимайте или качете PDF. После го отваряте оттук.', hint: 'например застраховка' },
  readings: { label: 'Показания', icon: 'bolt', tint: 'bg-coral-tint text-coral-ink', empty: 'Числата от електромера и водомера по дати. Сумите са в „Сметки“.', hint: 'например водомер в банята' },
}
