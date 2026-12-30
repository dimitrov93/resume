'use client'

import { Fragment, useState } from 'react'
import { ReminderSheet, type RuleOf } from '@/components/app/ReminderSheet'
import { Icon } from '@/components/Icon'
import { TwoLines } from '@/components/ui'
import { carDates } from '@/lib/cars'
import { shortDate } from '@/lib/dates'
import { carRule, commonRule, ruleNote, ruleWords, type RuleFields } from '@/lib/expiry'
import { useStore } from '@/lib/store'

/** All the rules for what runs out in one place: the common one, and what holds for every paper of every car. */
export function ExpiryRules() {
  const { data } = useStore()
  const [open, setOpen] = useState<RuleOf | 'all' | null>(null)
  const rules = data.reminder_rules
  const row = (key: string, title: string, rule: RuleFields, note: string, own: boolean, onClick: () => void) => (
    <button key={key} onClick={onClick} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${own ? 'bg-sun' : 'bg-ground text-pine'}`}><Icon name="bell" size={22} /></span>
      <TwoLines title={title} note={[ruleWords(rule.days), note].filter(Boolean).join(', ')} />
      <Icon name="back" size={18} weight={2.6} className="shrink-0 rotate-180 text-edge" />
    </button>
  )
  const common = commonRule(rules)
  const cars = data.cars.map((car) => ({ car, dates: carDates(car).filter((d) => d.date || carRule(rules, car.id, d.key).own) })).filter((c) => c.dates.length)
  return (
    <>
      <h2 className="mx-1 mt-6 mb-2">Преди нещо да изтече</h2>
      <div className="card">{row('all', 'Общо правило', common, ruleNote(common, data.members), true, () => setOpen('all'))}</div>
      <p className="note mx-1 mt-2">За коли, документи, ваксини и прегледи на любимците. Всеки срок на кола може да има и свое.</p>
      {cars.map(({ car, dates }) => (
        <Fragment key={car.id}>
          <h3 className="mx-1 mt-4 mb-2 flex items-center gap-2 font-black"><Icon name="car" size={22} className="text-pine" />{car.name}</h3>
          <div className="card divide-y-2 divide-ground">
            {dates.map(({ key, name, date }) => {
              const { rule, own } = carRule(rules, car.id, key)
              return row(key, date ? `${name}, ${shortDate(date)}` : name, rule, [ruleNote(rule, data.members), own ? 'свое правило' : 'по общото'].filter(Boolean).join(', '), !!own, () => setOpen({ car, what: key, name, due: date }))
            })}
          </div>
        </Fragment>
      ))}
      {open && <ReminderSheet of={open === 'all' ? undefined : open} onClose={() => setOpen(null)} />}
    </>
  )
}
