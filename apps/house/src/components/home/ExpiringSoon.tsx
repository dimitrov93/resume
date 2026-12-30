'use client'

import Link from 'next/link'
import { Icon, type IconName } from '@/components/Icon'
import { DueBadge, TwoLines } from '@/components/ui'
import { carDates, carUrl } from '@/lib/cars'
import { daysUntil, shortDate } from '@/lib/dates'
import { petUrl } from '@/lib/pets'
import { useStore } from '@/lib/store'

const DAYS = 60
const SHOWN = 4
type Expiring = { what: string; of: string; date: string | null; href: string; icon: IconName }

/** Papers of the cars, vaccines of the pets and documents that run out in the next two months. */
export function ExpiringSoon() {
  const { data } = useStore()
  const all: Expiring[] = [
    ...data.cars.flatMap((c) => carDates(c).map((d) => ({ what: d.short, of: c.name, date: d.date, href: carUrl(c.id), icon: 'car' as const }))),
    // What is due today is under "За днес".
    ...data.pet_care.filter((c) => (c.kind === 'vaccine' || c.kind === 'visit') && c.due && daysUntil(c.due) > 0).map((c) => ({ what: c.name, of: data.pets.find((p) => p.id === c.pet_id)?.name ?? '', date: c.due, href: petUrl(c.pet_id), icon: 'paw' as const })),
    ...data.documents.map((d) => ({ what: d.title, of: 'Документ', date: d.expires_on, href: '/dom', icon: 'file' as const })),
  ]
  const soon = all
    .filter((s): s is Expiring & { date: string } => !!s.date && daysUntil(s.date) <= DAYS)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, SHOWN)
  if (!soon.length) return null
  return (
    <section>
      <h2 className="mx-1 mt-5 mb-2">Изтича скоро</h2>
      <ul className="card px-3 py-1.5">
        {soon.map((s) => (
          <li key={s.what + s.of + s.date}>
            <Link href={s.href} className="press flex min-h-14 items-center gap-3 py-1.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-ground text-pine"><Icon name={s.icon} size={22} /></span>
              <TwoLines title={s.what} note={`${s.of}, ${shortDate(s.date)}`} />
              <DueBadge date={s.date} soon={14} tint="bg-sun" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
