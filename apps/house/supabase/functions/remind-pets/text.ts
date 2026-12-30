export type PetReminder = { id: string; pet: string; pet_name: string; name: string; days: number }

export const petReminderText = ({ id, pet, pet_name, name, days }: PetReminder) => ({
  title: `${pet_name}: ${name.charAt(0).toLowerCase() + name.slice(1)}`,
  body: days ? 'След седмица. Време е да запазиш час.' : 'Днес е денят. Отбележи го, когато е готово.',
  url: `/dom/lyubimtsi?koi=${pet}`,
  tag: `pet-${id}`,
})
