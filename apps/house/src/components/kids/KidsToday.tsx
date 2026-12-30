'use client'

import Link from 'next/link'
import { Face } from '@/components/kids/KidPicture'
import { FEE_LOOK, lookOf } from '@/components/kids/look'
import { MEDICINE_LOOK } from '@/components/pets/care'
import { Tick, Tile, TwoLines } from '@/components/ui'
import { shortDate } from '@/lib/dates'
import { driveText, hm, kidUrl, kidsToday } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { showMoney } from '@/lib/units'
import { useKids, useWho } from '@/lib/useKids'

const LINK = 'press flex min-h-16 min-w-0 flex-1 items-center gap-3 px-1 py-2'

/** What the children have today, as rows between the tasks. An activity has no tick: it only happens. */
export function KidsToday() {
  const { data } = useStore()
  const { giveDose, pay } = useKids()
  const name = useWho()
  const { happenings, open, fees } = kidsToday(data)
  const tick = (label: string, done: () => void) => <button aria-label={label} onClick={done} className="press grid size-12 shrink-0 place-items-center"><Tick /></button>
  const who = (kid: string, note: string) => <><span className="font-extrabold text-pine">{kid}</span>{note && `, ${note}`}</>
  return (
    <>
      {happenings.map((h) => (
        <li key={h.item.id} className="flex items-center">
          <span className="grid size-12 shrink-0 place-items-center"><Face kid={h.kid} size={36} /></span>
          <Link href={kidUrl(h.kid.id)} className={LINK}><TwoLines title={[h.item.title, h.at && hm(h.at)].filter(Boolean).join(', ')} note={who(h.kid.name, driveText(h, name))} /><Tile {...lookOf(h.item)} /></Link>
        </li>
      ))}
      {open.map(({ kid, course, slot }) => (
        <li key={course.id + slot} className="flex items-center">
          {tick(`Дадено: ${course.title}, ${hm(course.hours[slot])}, ${kid.name}`, () => void giveDose(course, slot))}
          <Link href={kidUrl(kid.id)} className={LINK}><TwoLines title={`${course.title}, ${hm(course.hours[slot])}`} note={who(kid.name, course.note)} /><Tile {...MEDICINE_LOOK} /></Link>
        </li>
      ))}
      {fees.map((f) => (
        <li key={f.id} className="flex items-center">
          {tick(`Платих: ${f.title}`, () => void pay(f))}
          <Link href={kidUrl(f.kid_id!, 'gradina')} className={LINK}><TwoLines title={f.title} note={who(data.kids.find((k) => k.id === f.kid_id)?.name ?? '', `${showMoney(Number(f.data.amount))}, до ${shortDate(f.day!)}`)} /><Tile {...FEE_LOOK} /></Link>
        </li>
      ))}
    </>
  )
}
