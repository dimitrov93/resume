import type { IconName } from '@/components/Icon'
import type { Note, Trade } from '@/lib/types'

/** What kinds of repairers there are. A new one goes in the check of `notes.trade` too. */
export const TRADES: Record<Trade, { label: string; icon: IconName; tint: string }> = {
  cars: { label: 'Коли', icon: 'car', tint: 'bg-sky-tint text-sky-ink' },
  heating: { label: 'Парно', icon: 'flame', tint: 'bg-coral-tint text-coral-ink' },
  plumbing: { label: 'ВиК', icon: 'drop', tint: 'bg-sky-tint text-sky-ink' },
  electric: { label: 'Ток', icon: 'bolt', tint: 'bg-honey-tint text-honey-ink' },
  cooling: { label: 'Климатици', icon: 'snow', tint: 'bg-sky-tint text-sky-ink' },
  appliances: { label: 'Уреди', icon: 'washer', tint: 'bg-leaf-tint text-leaf-ink' },
  repairs: { label: 'Ремонти', icon: 'roller', tint: 'bg-honey-tint text-honey-ink' },
  roof: { label: 'Покрив', icon: 'roof', tint: 'bg-coral-tint text-coral-ink' },
  windows: { label: 'Дограма', icon: 'window', tint: 'bg-leaf-tint text-leaf-ink' },
  furniture: { label: 'Мебели', icon: 'sofa', tint: 'bg-honey-tint text-honey-ink' },
  locks: { label: 'Ключар', icon: 'key', tint: 'bg-coral-tint text-coral-ink' },
  garden: { label: 'Градина', icon: 'leaf', tint: 'bg-leaf-tint text-leaf-ink' },
  computers: { label: 'Компютри', icon: 'laptop', tint: 'bg-sky-tint text-sky-ink' },
  other: { label: 'Друг', icon: 'phone', tint: 'bg-chip' },
}

/** Without a chosen kind it counts as another one. */
export const tradeOf = (note: Note): Trade => note.trade ?? 'other'
