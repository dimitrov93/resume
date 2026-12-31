'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Icon } from '@/components/Icon'
import type { YardCar, YardPet, Yard } from '@/lib/alive'
import { monthWord } from '@/lib/bills'
import { carUrl } from '@/lib/cars'
import { daysUntil, dueLabel, shortDate } from '@/lib/dates'
import { basketUrl, itemsOnList, allLists } from '@/lib/items'
import { celebrate } from '@/lib/lately'
import { petUrl, slotsOf, whenDue, type PetJob } from '@/lib/pets'
import { useStore } from '@/lib/store'
import { rowsOf } from '@/lib/taskRows'
import { many, products } from '@/lib/text'
import type { Task } from '@/lib/types'
import { aboutTotal } from '@/lib/units'
import { usePets } from '@/lib/usePets'
import type { SpotName } from './scene'

type CardProps = { tag?: string; late?: boolean; title: string; children?: React.ReactNode; foot: React.ReactNode }
const Card = ({ tag, late, title, children, foot }: CardProps) => (
  <>
    {tag && <p className={`text-[15px] leading-5 font-extrabold ${late ? 'text-late' : 'text-soft'}`}>{tag}</p>}
    <h2 id="thing" className="pr-12 text-[25px]! leading-[29px]! text-balance break-words">{title}</h2>
    <div className="mt-2 text-soft">{children}</div>
    <div className="mt-auto grid shrink-0 gap-1 pt-4">{foot}</div>
  </>
)
const Main = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="main-btn grid place-items-center">{children}</Link>
const Quiet = 'press grid h-11 place-items-center font-extrabold text-pine'

const lateBy = (date: string) => {
  const n = daysUntil(date)
  return n < 0 ? `Изтече преди ${many(-n, 'ден', 'дни')}` : n === 0 ? 'Изтича днес' : `Изтича след ${many(n, 'ден', 'дни')}`
}
function CarCard({ car }: { car: YardCar }) {
  const [first, ...more] = car.papers
  if (!first) return <Card title={car.name} foot={<Main href={carUrl(car.id)}>Отвори колата</Main>}>Всичко ѝ е наред.</Card>
  return (
    <Card tag={lateBy(first.date)} late={daysUntil(first.date) <= 0} title={`${first.name}, ${car.name}`} foot={<Main href={carUrl(car.id)}>Отвори колата</Main>}>
      {more.length > 0 && <p>Скоро и: {more.map((p) => `${p.name.toLowerCase()} (${shortDate(p.date)})`).join(', ')}.</p>}
      <p>Снимай новия документ от страницата на колата и датата се попълва сама.</p>
    </Card>
  )
}
const jobName = (job: PetJob) => ('care' in job ? job.care.name : job.course.times > 1 ? `${job.course.name}, ${slotsOf(job.course)[job.slot].toLowerCase()}` : job.course.name)
function PetCard({ pet, onDone }: { pet: YardPet; onDone: () => void }) {
  const { giveCare, giveDose } = usePets()
  const [job, ...more] = pet.jobs
  if (!job) return null
  const done = () => {
    void ('care' in job ? giveCare(job.care) : giveDose(job.course, job.slot))
    onDone()
  }
  const late = 'care' in job && daysUntil(job.care.due) < 0
  return (
    <Card tag={'care' in job ? `${pet.name}, ${whenDue(job.care.due)}` : `${pet.name}, днес`} late={late} title={jobName(job)} foot={<><button onClick={done} className="main-btn">Готово</button><Link href={petUrl(pet.id)} className={Quiet}>Отвори {pet.name}</Link></>}>
      {more.length > 0 && `После: ${more.map(jobName).join(', ')}.`}
    </Card>
  )
}
function TaskCard({ task, onOpen, onDone }: { task: Task; onOpen: () => void; onDone: () => void }) {
  const { data, setDone, say } = useStore()
  const rows = rowsOf(data, task.id)
  const left = rows.filter((r) => !r.done).length
  const done = () => {
    celebrate(task.id, 900)
    void setDone(task.id, true)
    say('Готово!', () => void setDone(task.id, false))
    onDone()
  }
  return (
    <Card tag={dueLabel(task.due)} late={!!task.due && daysUntil(task.due) < 0} title={task.title} foot={rows.length ? <button onClick={onOpen} className="main-btn">Отвори списъка</button> : <><button onClick={done} className="main-btn">Готово</button><button onClick={onOpen} className={Quiet}>Отвори задачата</button></>}>
      {rows.length ? `Остават ${left} от ${rows.length}.` : task.note}
    </Card>
  )
}
function BasketCard() {
  const { data } = useStore()
  const lists = allLists(data).map((l) => ({ ...l, items: itemsOnList(data, l.id).filter((s) => !s.in_cart) })).filter((l) => l.items.length).sort((a, b) => b.items.length - a.items.length)
  const [list] = lists
  if (!list) return null
  return (
    <Card tag={list.name} title={[products(list.items.length), aboutTotal(list.items)].filter(Boolean).join(', ')} foot={<><Main href={basketUrl(list.id)}>Отвори кошницата</Main>{lists.slice(1, 2).map((l) => <Link key={l.id ?? 'main'} href={basketUrl(l.id)} className={Quiet}>{l.name}, {products(l.items.length)}</Link>)}</>}>
      <ul className="flex max-h-[84px] flex-wrap gap-1.5 overflow-hidden">{list.items.slice(0, 14).map((i) => <li key={i.id} className="rounded-2xl bg-chip px-3 py-1.5 text-[15px] font-bold text-ink">{i.name}</li>)}</ul>
    </Card>
  )
}

/** What a thing in the yard has to say, in the place of the list while the camera looks at it. */
export function ThingCard({ name, yard, onClose, onTask, onCheer }: { name: SpotName; yard: Yard; onClose: () => void; onTask: (task: Task) => void; onCheer: () => void }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const n = name.endsWith('1') ? 1 : 0
  return (
    <section ref={ref} tabIndex={-1} role="dialog" aria-labelledby="thing" className="alive-card">
      <button aria-label="Затвори" onClick={onClose} className="press absolute top-3 right-3 z-10 grid size-12 place-items-center rounded-2xl text-soft"><Icon name="close" size={22} weight={2.6} /></button>
      {name.startsWith('car') && yard.cars[n] && <CarCard car={yard.cars[n]} />}
      {name.startsWith('pet') && yard.pets[n] && <PetCard pet={yard.pets[n]} onDone={onCheer} />}
      {name === 'parcels' && yard.task && <TaskCard task={yard.task} onOpen={() => onTask(yard.task!)} onDone={onClose} />}
      {name === 'basket' && <BasketCard />}
      {name === 'mail' && yard.bills && (
        <Card tag="Сметки" title={`За ${monthWord(yard.bills.month)} още няма`} foot={<Main href="/dom/smetki">Отвори сметките</Main>}>
          <p>{yard.bills.names.join(', ')}.</p>
          <p>Запиши ги, когато дойдат.</p>
        </Card>
      )}
    </section>
  )
}
