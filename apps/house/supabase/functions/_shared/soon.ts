const WHEN: Record<number, string> = { 0: 'днес', 1: 'утре', 7: 'след седмица', 14: 'след 2 седмици', 30: 'след месец', 60: 'след 2 месеца' }

export const inDays = (days: number) => WHEN[days] ?? `след ${days} дни`
/** "изтича след месец", "изтече вчера" */
export const soon = (days: number) => (days < 0 ? `изтече ${days === -1 ? 'вчера' : `преди ${-days} дни`}` : `изтича ${inDays(days)}`)
