import type { IconName } from '@/components/Icon'
import type { KidPart } from '@/lib/kids'
import type { Activity, KidItem, KidRole } from '@/lib/types'

type Look = { icon: IconName; tint: string }
const [SKY, LEAF, HONEY, CORAL, MIST] = ['bg-sky-tint text-sky-ink', 'bg-leaf-tint text-leaf-ink', 'bg-honey-tint text-honey-ink', 'bg-coral-tint text-coral-ink', 'bg-mist text-pine']

export const ACTIVITY_LOOK: Record<Activity, Look> = {
  swim: { icon: 'swim', tint: SKY },
  ball: { icon: 'ball', tint: LEAF },
  dance: { icon: 'star', tint: CORAL },
  lang: { icon: 'talk', tint: HONEY },
  music: { icon: 'music', tint: CORAL },
  art: { icon: 'palette', tint: HONEY },
  lesson: { icon: 'book', tint: SKY },
  other: { icon: 'calendar', tint: MIST },
}
export const DOCTOR_LOOK: Look = { icon: 'vet', tint: MIST }
export const EVENT_LOOK: Look = { icon: 'calendar', tint: HONEY }
export const FEE_LOOK: Look = { icon: 'euro', tint: CORAL }
export const VACCINE_LOOK: Look = { icon: 'syringe', tint: SKY }
export const lookOf = (item: KidItem): Look => (item.kind === 'plan' ? ACTIVITY_LOOK[item.data.activity ?? 'other'] : item.kind === 'visit' ? DOCTOR_LOOK : EVENT_LOOK)
export const ROLE_LOOK: Record<KidRole, Look> = {
  doctor: DOCTOR_LOOK,
  teacher: { icon: 'book', tint: SKY },
  coach: { icon: 'ball', tint: LEAF },
  tutor: { icon: 'talk', tint: HONEY },
  sitter: { icon: 'person', tint: CORAL },
  family: { icon: 'home', tint: HONEY },
  other: { icon: 'person', tint: MIST },
}
export const PARTS: Record<KidPart, Look & { label: string }> = {
  lekar: { label: 'Лекар', ...DOCTOR_LOOK },
  vaksini: { label: 'Ваксини', ...VACCINE_LOOK },
  rastezh: { label: 'Растеж', icon: 'ruler', tint: LEAF },
  gradina: { label: 'Градина', icon: 'bag', tint: HONEY },
  spomeni: { label: 'Спомени', icon: 'camera', tint: CORAL },
  kontakti: { label: 'Контакти', icon: 'phone', tint: MIST },
}
