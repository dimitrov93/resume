'use client'

import Link from 'next/link'
import { daysUntil, inDays } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { LISTS, type ListId } from '@/lib/types'
import { showMoney, totalOf } from '@/lib/units'
import { Icon, type IconName } from './Icon'
import { Bar } from './ui'

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`

const Row = ({ href, icon, tint, name, note, right, under, children }: { href: string; icon: IconName; tint: string; name: string; note: string; right: string; under?: string; children?: React.ReactNode }) => (
  <li>
    <Link href={href} className="press flex min-h-[68px] items-center gap-3 py-2.5">
      <span className={`grid size-11 shrink-0 place-items-center self-start rounded-2xl ${tint}`}><Icon name={icon} size={24} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate font-extrabold">{name}</span>
          <span className="shrink-0 text-[15px] font-extrabold whitespace-nowrap">{right}</span>
        </span>
        <span className="flex items-baseline justify-between gap-3 text-[15px] leading-5 text-soft">
          <span className="min-w-0 truncate">{note}</span>
          {under && <span className="shrink-0 whitespace-nowrap">{under}</span>}
        </span>
        {children}
      </span>
    </Link>
  </li>
)

/** Every shopping list with what is on it, how much is left and about how much it costs. */
export function ShoppingLists() {
  const { data } = useStore()
  const lists = [{ id: null as string | null, name: 'Пазар' }, ...data.shopping_lists]
    .map((l) => ({ ...l, items: data.shopping.filter((s) => !s.bought_at && s.list_id === l.id) }))
    // The main list always exists; do not count it while it is empty and there are others.
    .filter((l) => l.id || l.items.length || !data.shopping_lists.length)
  return (
    <section>
      <div className="mx-1 mt-5 mb-2 flex items-baseline justify-between">
        <h2>Пазаруване</h2>
        <span className="text-[15px] font-extrabold text-soft">{many(lists.length, 'списък', 'списъка')}</span>
      </div>
      <ul className="rounded-[24px] bg-white px-3 py-1">
        {lists.map((l) => {
          const left = l.items.filter((s) => !s.in_cart)
          const inCart = l.items.length - left.length
          const total = totalOf(l.items)
          const note = left.length ? left.map((s) => s.name).join(', ') : l.items.length ? 'Всичко е в количката' : 'Празен, добави продукти'
          return (
            <Row key={l.id ?? 'main'} href={l.id ? `/pazar?list=${l.id}` : '/pazar'} icon="basket" tint="bg-coral-tint text-coral-ink" name={l.name} note={note} right={l.items.length ? many(l.items.length, 'продукт', 'продукта') : ''} under={total > 0 ? `около ${showMoney(total)}` : undefined}>
              {inCart > 0 && (
                <span className="mt-1.5 flex items-center gap-2.5">
                  <Bar value={inCart / l.items.length} color="#1d9a70" />
                  <span className="text-[14px] leading-4 font-extrabold text-leaf-ink">{inCart} от {l.items.length}</span>
                </span>
              )}
            </Row>
          )
        })}
      </ul>
    </section>
  )
}

const TASK_LISTS: { id: ListId; icon: IconName; tint: string }[] = [
  { id: 'house', icon: 'home', tint: 'bg-sky-tint text-sky-ink' },
  { id: 'home', icon: 'broom', tint: 'bg-leaf-tint text-leaf-ink' },
  { id: 'cars', icon: 'car', tint: 'bg-honey-tint text-honey-ink' },
]

/** The task lists with the task that comes next in each. */
export function TaskLists() {
  const { data } = useStore()
  return (
    <section>
      <h2 className="mx-1 mt-5 mb-2">Задачи по места</h2>
      <ul className="rounded-[24px] bg-white px-3 py-1">
        {TASK_LISTS.map(({ id, icon, tint }) => {
          const open = data.tasks.filter((t) => !t.done_at && t.list === id)
          const next = open[0] // sorted by date
          const late = !!next?.due && daysUntil(next.due) < 0
          return <Row key={id} href={`/zadachi?list=${id}`} icon={icon} tint={tint} name={LISTS[id]} note={next ? next.title : 'Няма задачи'} right={open.length ? many(open.length, 'задача', 'задачи') : ''} under={next?.due ? (late ? 'закъсняла' : daysUntil(next.due) === 1 ? 'утре' : inDays(next.due)) : undefined} />
        })}
      </ul>
    </section>
  )
}
