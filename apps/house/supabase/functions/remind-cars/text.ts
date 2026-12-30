export type Reminder = { id: string; name: string; plate: string; what: 'insurance' | 'casco' | 'inspection' | 'vignette'; due: string; days: number }

const WHAT = { insurance: 'Гражданската', casco: 'Каското', inspection: 'Прегледът', vignette: 'Винетката' }
const WHEN: Record<number, string> = { 0: 'днес', 1: 'утре', 7: 'след седмица', 30: 'след месец' }

export const reminderText = ({ id, name, what, due, days }: Reminder) => ({
  title: `${WHAT[what]} изтича ${WHEN[days] ?? `след ${days} дни`}`,
  body: `${name}, важи до ${due.split('-').reverse().join('.')}`,
  url: `/dom/garazh?kola=${id}`,
  tag: `car-${id}-${what}`,
})
