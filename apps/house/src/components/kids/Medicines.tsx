'use client'

import { Icon } from '@/components/Icon'
import type { Open } from '@/components/kids/KidSheets'
import { MEDICINE_LOOK } from '@/components/pets/care'
import { Tile, TwoLines } from '@/components/ui'
import { clock } from '@/lib/dates'
import { courseDays, doseOf, hm, itemsOf, runs } from '@/lib/kids'
import { useStore } from '@/lib/store'
import type { Kid } from '@/lib/types'
import { useKids, useWho } from '@/lib/useKids'

/** The medicines that are being given, with a button for every hour. */
export function Medicines({ kid, onOpen }: { kid: Kid; onOpen: (open: Open) => void }) {
  const { data } = useStore()
  const { giveDose } = useKids()
  const name = useWho()
  return itemsOf(data.kid_items, kid.id, 'course').filter((c) => runs(c)).map((c) => (
    <section key={c.id} className="card mt-3 p-4">
      <div className="flex items-center gap-3">
        <Tile {...MEDICINE_LOOK} />
        <TwoLines title={c.title} note={[c.note, courseDays(c)].filter(Boolean).join(', ')} />
        <button aria-label={`Още за ${c.title}`} onClick={() => onOpen({ is: 'stop', id: c.id })} className="press -mr-2 grid size-11 shrink-0 place-items-center"><Icon name="dots" weight={3.4} /></button>
      </div>
      <div className={`mt-3 grid gap-2.5 ${c.hours.length % 2 ? '' : 'grid-cols-2'}`}>
        {c.hours.map((hour, slot) => {
          const given = doseOf(data.kid_doses, c.id, slot)
          return (
            <button key={hour} aria-pressed={!!given} onClick={() => void giveDose(c, slot)} className={`press flex min-h-[60px] items-center gap-2.5 rounded-[18px] px-3.5 py-2 text-left font-black ${given ? 'bg-leaf-tint text-leaf-ink' : 'bg-honey-tint text-honey-ink'}`}>
              <span className={`grid size-[26px] shrink-0 place-items-center rounded-full border-[2.5px] ${given ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-current'}`}>{given && <Icon name="check" size={16} weight={3.6} className="pop" />}</span>
              <span className="min-w-0">{hm(hour)}<span className="block truncate text-[14px] leading-[18px] font-semibold">{given ? [given.given_by && name(given.given_by), clock(given.given_at)].filter(Boolean).join(', ') : 'още не'}</span></span>
            </button>
          )
        })}
      </div>
    </section>
  ))
}
