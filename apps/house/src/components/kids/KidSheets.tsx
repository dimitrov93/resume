'use client'

import { ACTIVITY_LOOK, DOCTOR_LOOK, EVENT_LOOK, FEE_LOOK, PARTS, ROLE_LOOK } from '@/components/kids/look'
import { EmergencyForm, EmergencySheet, MeasureForm, MeasuresSheet, MedicineForm, SizesForm, StopSheet, VaccineSheet } from '@/components/kids/HealthSheets'
import { DropKid, EventForm, FeeForm, KidForm, MemoryForm, PersonForm } from '@/components/kids/OtherSheets'
import { PickTile } from '@/components/kids/parts'
import { DaySheet, PlanSheet } from '@/components/kids/PlanSheets'
import { VisitForm, VisitSheet } from '@/components/kids/VisitSheets'
import { MEDICINE_LOOK } from '@/components/pets/care'
import { Sheet } from '@/components/ui'
import { ACTIVITIES, VACCINES, happeningsOf } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { Activity } from '@/lib/types'

/** Which sheet is open; `id` is a row of kid_items. */
export type Open =
  | { is: 'pick' | 'school' | 'activity' | 'medicine' | 'measure' | 'measures' | 'sizes' | 'emergency' | 'emergency-edit' | 'kid' | 'new-kid' | 'drop' }
  | { is: 'plan'; id?: string; activity?: Activity }
  | { is: 'day' | 'visit' | 'stop'; id: string }
  | { is: 'visit-edit'; id?: string; why?: string }
  | { is: 'event' | 'fee' | 'memory' | 'person'; id?: string }
  | { is: 'vaccine'; code: string }

type Props = { open: Open; onOpen: (open: Open | null) => void; /** The child of the page; on the common page the first one is offered. */ kid?: string; day: string; onAdded: (id: string) => void; onDropped?: () => void }

/** All sheets of the children, one at a time. */
export function KidSheets({ open, onOpen, kid: id, day, onAdded, onDropped }: Props) {
  const { data } = useStore()
  const onClose = () => onOpen(null)
  const kid = data.kids.find((k) => k.id === id) ?? data.kids[0]
  if (open.is === 'new-kid') return <KidForm key="new" onAdded={onAdded} onClose={onClose} />
  if (!kid) return null
  const item = 'id' in open ? data.kid_items.find((i) => i.id === open.id) : undefined
  // Deleted from the other phone in the meantime.
  if ('id' in open && open.id && !item) return null
  const base = { item, kid: kid.id, onClose }
  const tile = (look: { icon: Parameters<typeof PickTile>[0]['icon']; tint: string }, label: string, to: Open) => <PickTile key={label} icon={look.icon} tint={look.tint} label={label} onClick={() => onOpen(to)} />
  switch (open.is) {
    case 'pick':
      return (
        <Sheet key="pick" title="Какво записваме?" onClose={onClose}>
          <div className="grid grid-cols-2 gap-2.5">
            {tile({ icon: 'calendar', tint: ACTIVITY_LOOK.swim.tint }, 'Занимание', { is: 'activity' })}
            {tile(DOCTOR_LOOK, 'Час при лекар', { is: 'visit-edit' })}
            {tile(MEDICINE_LOOK, 'Лекарство', { is: 'medicine' })}
            {tile(PARTS.rastezh, 'Мерене', { is: 'measure' })}
            {tile({ icon: 'bag', tint: EVENT_LOOK.tint }, 'Среща или празник', { is: 'event' })}
            {tile({ icon: 'euro', tint: ROLE_LOOK.other.tint }, 'Такса', { is: 'fee' })}
            {tile(PARTS.spomeni, 'Спомен', { is: 'memory' })}
            {tile({ icon: 'phone', tint: ROLE_LOOK.coach.tint }, 'Контакт', { is: 'person' })}
          </div>
        </Sheet>
      )
    case 'school':
      return (
        <Sheet key="school" title="Какво записваме?" onClose={onClose}>
          <div className="grid grid-cols-2 gap-2.5">{tile(EVENT_LOOK, 'Дата', { is: 'event' })}{tile(FEE_LOOK, 'Такса', { is: 'fee' })}</div>
        </Sheet>
      )
    case 'activity':
      return (
        <Sheet key="activity" title="Какво занимание?" onClose={onClose}>
          <div className="grid grid-cols-2 gap-2.5">{keysOf(ACTIVITIES).map((activity) => tile(ACTIVITY_LOOK[activity], ACTIVITIES[activity], { is: 'plan', activity }))}</div>
        </Sheet>
      )
    case 'plan':
      return <PlanSheet key="plan" {...base} activity={open.activity} day={day} />
    case 'day': {
      const happening = happeningsOf(data, day).find((h) => h.item.id === open.id)
      return happening ? <DaySheet key="day" happening={happening} onEdit={() => onOpen({ is: 'plan', id: open.id })} onClose={onClose} /> : null
    }
    case 'visit':
      return <VisitSheet key="visit" item={item!} kid={data.kids.find((k) => k.id === item!.kid_id) ?? kid} onEdit={() => onOpen({ is: 'visit-edit', id: open.id })} onClose={onClose} />
    case 'visit-edit':
      return <VisitForm key="visit-edit" {...base} why={open.why} />
    case 'emergency':
      return <EmergencySheet key="emergency" kid={kid} onEdit={() => onOpen({ is: 'emergency-edit' })} onClose={onClose} />
    case 'emergency-edit':
      return <EmergencyForm key="emergency-edit" kid={kid} onClose={onClose} />
    case 'medicine':
      return <MedicineForm key="medicine" kid={kid.id} onClose={onClose} />
    case 'stop':
      return <StopSheet key="stop" item={item!} onClose={onClose} />
    case 'vaccine':
      return <VaccineSheet key="vaccine" kid={kid} code={open.code} onBook={() => onOpen(bookVaccine(open.code))} onClose={onClose} />
    case 'measure':
      return <MeasureForm key="measure" kid={kid.id} onClose={onClose} />
    case 'measures':
      return <MeasuresSheet key="measures" kid={kid} onClose={onClose} />
    case 'sizes':
      return <SizesForm key="sizes" kid={kid} onClose={onClose} />
    case 'event':
      return <EventForm key="event" {...base} />
    case 'fee':
      return <FeeForm key="fee" {...base} />
    case 'memory':
      return <MemoryForm key="memory" {...base} />
    case 'person':
      return <PersonForm key="person" {...base} />
    case 'kid':
      return <KidForm key="kid" kid={kid} onDrop={() => onOpen({ is: 'drop' })} onClose={onClose} />
    case 'drop':
      return <DropKid key="drop" kid={kid} onDropped={() => onDropped?.()} onClose={onClose} />
  }
}
export const bookVaccine = (code: string): Open => ({ is: 'visit-edit', why: `Ваксина: ${VACCINES.find((v) => v.key === code)!.name.toLowerCase().replace('(бцж)', '(БЦЖ)').replace('хепатит b', 'хепатит B')}` })
