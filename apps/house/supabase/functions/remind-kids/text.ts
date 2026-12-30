export type KidReminder = { is: 'plan' | 'visit' | 'event' | 'fee' | 'course' | 'vaccine'; key: string; kid: string; name: string; title: string; at?: string | null; place?: string | null; note?: string | null; tomorrow?: boolean }

const PART: Record<KidReminder['is'], string> = { plan: '', visit: '&chast=lekar', event: '&chast=gradina', fee: '&chast=gradina', course: '', vaccine: '&chast=vaksini' }
const BODY: Record<KidReminder['is'], (r: KidReminder) => string> = {
  plan: (r) => ['Време е за тръгване.', r.place].filter(Boolean).join(' '),
  visit: (r) => (r.tomorrow ? 'Утре. Виж въпросите, които да не забравите.' : ['След 1 час.', r.place].filter(Boolean).join(' ')),
  event: (r) => ['Утре.', r.note].filter(Boolean).join(' '),
  fee: () => 'Плаща се до утре.',
  course: (r) => r.note || 'Отбележи го, когато е дадено.',
  vaccine: () => 'След седмица е време. Запази час.',
}
const low = (s: string) => (/^.[А-ЯA-Z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))

export const kidReminderText = (r: KidReminder) => ({
  title: `${r.name}: ${low(r.title)}${r.at ? ` в ${r.at}` : ''}`,
  body: BODY[r.is](r),
  url: `/dom/detsa?koe=${r.kid}${PART[r.is]}`,
  tag: `kid-${r.key}`,
})
