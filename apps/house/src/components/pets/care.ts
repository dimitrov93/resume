import type { IconName } from '@/components/Icon'
import type { CareKind } from '@/lib/types'

/** How each kind of care looks. */
export const CARE_LOOK: Record<CareKind, { icon: IconName; tint: string }> = {
  vaccine: { icon: 'syringe', tint: 'bg-sky-tint text-sky-ink' },
  drops: { icon: 'drop', tint: 'bg-leaf-tint text-leaf-ink' },
  pill: { icon: 'pill', tint: 'bg-honey-tint text-honey-ink' },
  visit: { icon: 'vet', tint: 'bg-mist text-pine' },
  grooming: { icon: 'bath', tint: 'bg-sky-tint text-sky-ink' },
}
export const MEDICINE_LOOK = { icon: 'medicine', tint: 'bg-coral-tint text-coral-ink' } as const
export const FOOD_LOOK = { icon: 'bowl', tint: 'bg-honey-tint text-honey-ink' } as const
export const SCALE_LOOK = { icon: 'scale', tint: 'bg-honey-tint text-honey-ink' } as const
