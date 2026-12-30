import { soon } from '../_shared/soon.ts'

/** For a document `name` is its title and there is no plate. */
export type Reminder = { id: string; name: string; plate: string; what: 'insurance' | 'casco' | 'inspection' | 'vignette' | 'document'; due: string; days: number }

const WHAT = { insurance: 'гражданската', casco: 'каското', inspection: 'прегледът', vignette: 'винетката' }

/** The car is first, so with more than one it is clear at once which it is. */
export const reminderText = ({ id, name, plate, what, due, days }: Reminder) => ({
  title: `${name}: ${what === 'document' ? '' : `${WHAT[what]} `}${soon(days)}`,
  body: [plate, days < 0 ? 'Нова ли е вече? Впиши датата или снимай документа.' : `${plate ? 'важи' : 'Важи'} до ${due.split('-').reverse().join('.')}`].filter(Boolean).join(days < 0 ? '. ' : ', '),
  url: what === 'document' ? '/dom' : `/dom/garazh?kola=${id}`,
  tag: `car-${id}-${what}`,
})
