import { addDays, shortDate, todayIso } from './dates.ts'
import { many } from './text.ts'
import type { Car, ReminderRule, RulePaper } from './types'

/** What a person chooses: how many days before, at what hour, every day after that, and whose phones (null is everybody's). */
export type RuleFields = Pick<ReminderRule, 'days' | 'hour' | 'again' | 'member'>
/** Without a saved rule; the same as in private.reminder_rule (0031_reminder_rules.sql). */
export const DEFAULT_RULE: RuleFields = { days: [30, 7, 1, 0], hour: 9, again: true, member: null }
/** `label` is under the bell, `words` is said before "преди". */
export const STEPS = [
  { days: 60, label: '2 мес.', words: '2 месеца' },
  { days: 30, label: '1 мес.', words: 'месец' },
  { days: 14, label: '14 дни', words: '2 седмици' },
  { days: 7, label: '7 дни', words: 'седмица' },
  { days: 3, label: '3 дни', words: '3 дни' },
  { days: 1, label: '1 ден', words: 'ден' },
  { days: 0, label: 'в деня', words: 'в деня' },
]
export const FIRST_HOUR = 6
export const LAST_HOUR = 22

const pick = ({ days, hour, again, member }: ReminderRule): RuleFields => ({ days, hour, again, member })
/** The rule for everything that runs out. */
export const commonRule = (rules: ReminderRule[]): RuleFields => {
  const saved = rules.find((r) => r.what === 'all')
  return saved ? pick(saved) : DEFAULT_RULE
}
/** The rule for a paper of a car; `own` is the saved row when it has one of its own. */
export function carRule(rules: ReminderRule[], car: string, what: RulePaper): { rule: RuleFields; own?: ReminderRule } {
  const own = rules.find((r) => r.car_id === car && r.what === what)
  if (own) return { rule: pick(own), own }
  const common = commonRule(rules)
  // A vignette can be for a month only, so a month before its end is too early for it.
  return { rule: what === 'vignette_due' ? { ...common, days: common.days.filter((d) => d < 30) } : common }
}

/** "Месец, седмица и ден преди и в деня" */
export function ruleWords(days: number[]) {
  const before = STEPS.filter((s) => s.days && days.includes(s.days)).map((s) => s.words)
  const list = before.length > 1 ? `${before.slice(0, -1).join(', ')} и ${before.at(-1)}` : before.join()
  const all = [list && `${list} преди`, days.includes(0) && 'в деня'].filter(Boolean).join(' и ')
  return all ? all[0].toUpperCase() + all.slice(1) : 'Без известия'
}
export const notices = (n: number) => many(n, 'известие', 'известия')
/** The days on which the phone will still ring for this date. */
export const ringDays = (due: string, days: number[], today = todayIso()) =>
  STEPS.filter((s) => days.includes(s.days)).map((s) => addDays(due, -s.days)).filter((d) => d >= today).map((d) => shortDate(d, today))

/** How the rule reads for a car: the hour, and whose phone when it is one person's. */
export const ruleNote = (rule: RuleFields, names: { user_id: string; name: string }[]) =>
  rule.days.length ? [`${rule.hour}:00 ч.`, rule.member && `само ${names.find((m) => m.user_id === rule.member)?.name ?? 'един телефон'}`].filter(Boolean).join(', ') : ''
export const ofCar = (car: Pick<Car, 'id'>) => (r: ReminderRule) => r.car_id === car.id
