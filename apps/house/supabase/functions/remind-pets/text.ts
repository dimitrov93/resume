import { inDays } from '../_shared/soon.ts'

export type PetReminder = { id: string; pet: string; pet_name: string; name: string; days: number }

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const petReminderText = ({ id, pet, pet_name, name, days }: PetReminder) => ({
  title: `${pet_name}: ${name.charAt(0).toLowerCase() + name.slice(1)}`,
  body: days > 0 ? `${cap(inDays(days))}. Време е да запазиш час.` : days ? 'Срокът мина. Отбележи го, когато е готово.' : 'Днес е денят. Отбележи го, когато е готово.',
  url: `/dom/lyubimtsi?koi=${pet}`,
  tag: `pet-${id}`,
})
