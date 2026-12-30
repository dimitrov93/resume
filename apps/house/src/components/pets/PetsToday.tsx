'use client'

import Link from 'next/link'
import { CARE_LOOK, MEDICINE_LOOK } from '@/components/pets/care'
import { Tile, TwoLines } from '@/components/ui'
import { daysUntil } from '@/lib/dates'
import { petUrl, slotsOf, whenDue, type PetJob } from '@/lib/pets'
import { usePets } from '@/lib/usePets'

/** What the pets need, as rows between the tasks for today. */
export function PetsToday({ jobs }: { jobs: PetJob[] }) {
  const { giveCare, giveDose } = usePets()
  return jobs.map((job) => {
    const { pet } = job
    const row =
      'care' in job
        ? { key: job.care.id, name: job.care.name, late: daysUntil(job.care.due) < 0 && whenDue(job.care.due), note: '', look: CARE_LOOK[job.care.kind], done: () => void giveCare(job.care) }
        : { key: job.course.id + job.slot, name: job.course.name, late: false, note: [job.course.times > 1 && slotsOf(job.course)[job.slot].toLowerCase(), job.course.dose].filter(Boolean).join(', '), look: MEDICINE_LOOK, done: () => void giveDose(job.course, job.slot) }
    return (
      <li key={row.key} className="flex items-center">
        <button aria-label={`Отметни: ${row.name}, ${pet.name}`} onClick={row.done} className="press grid size-12 shrink-0 place-items-center">
          <span className="size-[30px] rounded-[11px] border-[2.5px] border-edge bg-white" />
        </button>
        <Link href={petUrl(pet.id)} className="press flex min-h-16 min-w-0 flex-1 items-center gap-3 px-1 py-2">
          <TwoLines title={row.name} note={<><span className="font-extrabold text-pine">{pet.name}</span>{row.note && `, ${row.note}`}{row.late && <span className="font-extrabold text-late">, {row.late}</span>}</>} />
          <Tile {...row.look} />
        </Link>
      </li>
    )
  })
}
