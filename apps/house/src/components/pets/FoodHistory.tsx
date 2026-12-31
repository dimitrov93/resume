'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { BillBars } from '@/components/house/BillBars'
import { Menu, MenuItem } from '@/components/Menu'
import { FoodRow } from '@/components/pets/FoodCard'
import { Bar, Sheet } from '@/components/ui'
import { addMonths, bigMoney, isIn, isYear, monthTitle, oneMonth, wholeYear } from '@/lib/bills'
import { daysUntil, shortDate } from '@/lib/dates'
import { dueTone } from '@/lib/pets'
import { costOfFood, foodFacts, kilosOf, lastedDays, showDaily } from '@/lib/petFood'
import { useStore } from '@/lib/store'
import { many } from '@/lib/text'
import type { Pet, PetFood } from '@/lib/types'
import { showMoney, showNumber } from '@/lib/units'

const monthOf = (f: PetFood) => `${f.bought_on.slice(0, 7)}-01`

/** All the food that was bought for a pet: what the last year says, then every year with its months and purchases. */
export function FoodHistory({ pet, onNew, onOpen, onClose }: { pet: Pet; onNew: () => void; onOpen: (id: string) => void; onClose: () => void }) {
  const rows = useStore().data.pet_food.filter((f) => f.pet_id === pet.id)
  const [picked, setPicked] = useState(wholeYear(rows[0]?.bought_on.slice(0, 4) ?? ''))
  const years = [...new Set(rows.map((f) => f.bought_on.slice(0, 4)))]
  // The last purchase of a year can be deleted while it is open.
  const period = years.includes(picked.from.slice(0, 4)) || !years.length ? picked : wholeYear(years[0])
  const year = period.from.slice(0, 4)
  const single = !isYear(period)
  const inPeriod = rows.filter((f) => isIn(period, monthOf(f)))
  const lasted = lastedDays(rows)
  const { lasts, ends, daily, month, kilo } = foodFacts(rows)
  const facts = [
    daily !== null && { label: 'На ден', value: showDaily(daily) },
    lasts && { label: 'Купува се на', value: many(lasts, 'ден', 'дни') },
    month !== null && { label: 'На месец', value: showMoney(month) },
    kilo && { label: 'За килограм', value: showMoney(kilo) },
  ].filter((f) => !!f)
  const left = ends ? daysUntil(ends) : 0
  const kg = kilosOf(inPeriod)

  return (
    <Sheet tall title={`Храната на ${pet.name}`} onClose={onClose}>
      {rows.length ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 pb-4">
          {facts.length > 0 && (
            <section className="card p-4">
              {ends && lasts && (
                <div className="mb-3.5">
                  <p className="mb-2 flex items-baseline justify-between gap-3"><b className="text-[20px] leading-[26px] font-black">{left < 0 ? 'Свърши ли храната?' : `Стига докъм ${shortDate(ends)}`}</b><span className="note shrink-0">{left < 0 ? `очаквано ${shortDate(ends)}` : left ? `още ${many(left, 'ден', 'дни')}` : 'днес'}</span></p>
                  <div className="flex"><Bar value={left / lasts} late={dueTone(ends) !== 'ok'} /></div>
                </div>
              )}
              <dl className="grid grid-cols-2 gap-2.5">
                {facts.map((f) => <div key={f.label} className="flex flex-col-reverse justify-end rounded-[18px] bg-chip px-3.5 py-2.5"><dd className="text-[18px] leading-6 font-black">{f.value}</dd><dt className="text-[14px] leading-[18px]">{f.label}</dt></div>)}
              </dl>
              <p className="note mt-2.5">Приблизително, по покупките от последната година.</p>
            </section>
          )}

          <section className="card px-2.5 pt-3.5 pb-2">
            <div className="flex items-start justify-between gap-3 px-2">
              <div aria-live="polite" className="min-w-0">
                <h3 className="text-[18px] leading-6 font-black">{single ? monthTitle(period.from) : `Цялата ${year} година`}</h3>
                <p className="text-[34px] leading-[42px] font-black tabular-nums">{bigMoney(costOfFood(inPeriod))}</p>
                <p className="note">{inPeriod.length ? [many(inPeriod.length, 'покупка', 'покупки'), kg && `${showNumber(kg)} кг`].filter(Boolean).join(', ') : 'няма купена храна'}</p>
              </div>
              {years.length > 1 && (
                <Menu label="Избери година" width="180px" className="press flex h-11 items-center gap-1.5 rounded-2xl bg-mist pr-3 pl-4 text-[16px] font-extrabold text-pine" button={(on) => <>{year}<Icon name="down" size={18} weight={3} className={on ? 'rotate-180' : ''} /></>}>
                  {(close) => years.map((y) => <MenuItem key={y} icon="calendar" on={y === year} onClick={() => { close(); setPicked(wholeYear(y)) }}>{y}</MenuItem>)}
                </Menu>
              )}
            </div>
            <BillBars
              months={Array.from({ length: 12 }, (_, i) => addMonths(`${year}-01-01`, i)).map((m) => ({ month: m, sum: costOfFood(rows.filter((f) => monthOf(f) === m)), partial: false }))}
              picked={period}
              onPick={(m) => setPicked(single && m === period.from ? wholeYear(year) : oneMonth(m))}
            />
          </section>

          {inPeriod.length > 0 && (
            <ul className="card divide-y-2 divide-ground px-4 py-1">
              {inPeriod.map((f) => <li key={f.id}><FoodRow whole food={f} lasted={lasted.get(f.id)} onOpen={() => onOpen(f.id)} /></li>)}
            </ul>
          )}
        </div>
      ) : (
        <p className="mx-1 text-soft">Още няма записана храна.</p>
      )}
      <div className="sticky bottom-0 z-20 -mx-[18px] bg-ground px-[18px] pt-2.5 pb-[calc(env(safe-area-inset-bottom)+14px)]">
        <button onClick={onNew} className="main-btn">Добави храна</button>
      </div>
    </Sheet>
  )
}
