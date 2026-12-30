'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Segmented, Sheet, SheetForm, TwoLines } from '@/components/ui'
import { FIRST_HOUR, LAST_HOUR, STEPS, carRule, commonRule, notices, ringDays, ruleNote, ruleWords, type RuleFields } from '@/lib/expiry'
import { useStore } from '@/lib/store'
import type { Car, RulePaper } from '@/lib/types'
import { usePush } from '@/lib/usePush'

/** One paper of a car; `due` is its last day. */
export type RuleOf = { car: Car; what: RulePaper; name: string; due: string | null }

/** When the phone rings before something runs out: for one paper of a car, or without `of` the common rule. */
export function ReminderSheet({ of, onClose }: { of?: RuleOf; onClose: () => void }) {
  const { data, me, add, edit, remove } = useStore()
  const rules = data.reminder_rules
  const { rule: old, own } = of ? carRule(rules, of.car.id, of.what) : { rule: commonRule(rules), own: rules.find((r) => r.what === 'all') }
  const [rule, setRule] = useState<RuleFields>(old)
  const [rung, setRung] = useState<number | null>(null)
  const { push, busy, flip } = usePush()
  const set = (patch: Partial<RuleFields>) => setRule((r) => ({ ...r, ...patch }))
  const people = [{ value: null, label: data.members.length > 2 ? 'Всички' : 'Двамата' }, ...data.members.map((m) => ({ value: m.user_id as string | null, label: m.user_id === me ? 'Само аз' : `Само ${m.name.split(' ')[0]}` }))]
  const days = of?.due ? ringDays(of.due, rule.days) : []

  const save = async () => {
    if (own) return edit('reminder_rules', own.id, rule)
    return !!(await add('reminder_rules', { ...rule, what: of?.what ?? 'all', car_id: of?.car.id ?? null }))
  }
  return (
    <Sheet title={of ? `${of.name}, ${of.car.name}` : 'Преди нещо да изтече'} onClose={onClose}>
      <SheetForm save={save}>
        <div role="group" aria-label="Кога да напомни" className="rope relative -mx-1.5 grid grid-cols-7">
          {STEPS.map((s) => {
            const on = rule.days.includes(s.days)
            return (
              <button
                key={s.days}
                type="button"
                aria-pressed={on}
                aria-label={s.days ? `${s.words} преди` : s.words}
                onClick={() => {
                  setRung(on ? null : s.days)
                  set({ days: on ? rule.days.filter((d) => d !== s.days) : [...rule.days, s.days] })
                }}
                className={`relative grid min-h-[72px] content-start justify-items-center gap-1.5 text-[13px] leading-4 font-extrabold ${on ? '' : 'text-soft'}`}
              >
                <span className={`press grid size-11 place-items-center rounded-full border-3 ${on ? 'border-sun bg-sun' : 'border-line bg-white text-edge'}`}><Icon name="bell" size={22} className={rung === s.days ? 'rung' : undefined} /></span>
                {s.label}
              </button>
            )
          })}
        </div>
        <p aria-live="polite" className="rounded-[18px] bg-ground px-3.5 py-2.5">
          {!rule.days.length ? <><b className="font-black">Няма да напомня.</b> Избери поне един ден.</>
            : of?.due ? days.length ? <><b className="font-black">{notices(days.length)}</b>: {days.join(', ')}</> : 'За тази дата няма повече известия.'
            : <><b className="font-black">{notices(rule.days.length)}</b> за всяко нещо</>}
        </p>
        <div className="flex items-center justify-between gap-3">
          <span className="font-extrabold">В колко часа</span>
          <span className="flex items-center gap-1">
            <button type="button" aria-label="По-рано" disabled={rule.hour <= FIRST_HOUR} onClick={() => set({ hour: rule.hour - 1 })} className="press grid size-11 place-items-center rounded-2xl bg-chip disabled:opacity-50"><Icon name="minus" size={20} weight={3} /></button>
            <span aria-live="polite" className="w-[60px] text-center text-[18px] font-black">{rule.hour}:00</span>
            <button type="button" aria-label="По-късно" disabled={rule.hour >= LAST_HOUR} onClick={() => set({ hour: rule.hour + 1 })} className="press grid size-11 place-items-center rounded-2xl bg-chip disabled:opacity-50"><Icon name="plus" size={20} weight={3} /></button>
          </span>
        </div>
        <button type="button" role="switch" aria-checked={rule.again} onClick={() => set({ again: !rule.again })} className="flex min-h-14 w-full items-center gap-3 text-left">
          <TwoLines title="Ако забравя" note="След срока напомня всеки ден, най-много месец, докато има нова дата" />
          <Switch on={rule.again} />
        </button>
        {data.members.length > 1 && <Segmented label="На кого" options={people} value={rule.member} onPick={(member) => set({ member })} />}
        {push?.phone === 'ready' && !push.cars && (rule.member === null || rule.member === me) && (
          <p className="note flex items-center justify-between gap-3">
            Известията на този телефон са изключени.
            <button type="button" disabled={busy} onClick={() => void flip('cars')} className="soft-btn h-11 shrink-0 px-4 text-[16px]">Включи</button>
          </p>
        )}
      </SheetForm>
      {of && own && (
        <button onClick={(e) => { const dialog = e.currentTarget.closest('dialog'); void remove('reminder_rules', own.id).then((ok) => ok && dialog?.close()) }} className="mt-2 h-11 w-full font-extrabold text-pine">Върни общото правило</button>
      )}
    </Sheet>
  )
}

export const Switch = ({ on, faded = false }: { on: boolean; faded?: boolean }) => (
  <span aria-hidden className={`flex h-8 w-[54px] shrink-0 rounded-full p-1 transition-colors ${on ? 'bg-leaf-ink' : 'bg-edge'} ${faded ? 'opacity-60' : ''}`}>
    <span className={`size-6 rounded-full bg-white transition-transform duration-300 ease-spring ${on ? 'translate-x-[22px]' : ''}`} />
  </span>
)

/** When the phone rings for this paper; `onOpen` shows the sheet that changes it, which must stand outside a form. */
export function ReminderRow({ of, onOpen }: { of: RuleOf; onOpen: () => void }) {
  const { data } = useStore()
  const { rule, own } = carRule(data.reminder_rules, of.car.id, of.what)
  return (
    <button type="button" onClick={onOpen} className="press flex w-full items-center gap-3 rounded-[20px] bg-honey-tint p-3 text-left">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-honey-ink"><Icon name="bell" /></span>
      <TwoLines title={ruleWords(rule.days)} note={[ruleNote(rule, data.members), own ? 'само за тази кола' : 'по общото правило'].filter(Boolean).join(', ')} />
      <Icon name="back" size={20} weight={2.6} className="shrink-0 rotate-180" />
    </button>
  )
}
