'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { Listening } from '@/components/tasks/Listening'
import { PickProducts } from '@/components/tasks/PickProducts'
import { RowsEditor, type ChangeRows } from '@/components/tasks/RowsEditor'
import { EVERY, MorePopup, RemindPopup, WhenPopup, WhoPopup } from '@/components/tasks/TaskPopups'
import { Sheet, SheetForm } from '@/components/ui'
import { daysUntil, dueLabel, readDay, todayIso, weekday } from '@/lib/dates'
import { giveVoice } from '@/lib/drafts'
import { guessList } from '@/lib/guess'
import { openHome, perHome } from '@/lib/home'
import { AI_TASKS } from '@/lib/items'
import { unfolded } from '@/lib/lately'
import { cleanHours, hourOf, hoursLabel } from '@/lib/remind'
import { useStore } from '@/lib/store'
import { isList, listName, nextLine, productOf, rowCount, seenRows, thingsIn, toSave, withRows, type DraftRow, type Written } from '@/lib/taskRows'
import { LISTS, type ListId, type Repeat, type Task, type TaskFields } from '@/lib/types'
import { useRowProducts } from '@/lib/useRowProducts'
import { useTaskRows } from '@/lib/useTaskRows'
import { useVoice } from '@/lib/useVoice'

type Props = { onClose: () => void; /** Opens with the products of Пазар. */ picking?: boolean } & (
  | { task?: Task; rows?: undefined; onSave?: undefined }
  /** A task that is not in the database yet: the changes go to `onSave`. */
  | { task: TaskFields; rows: DraftRow[]; onSave: (row: TaskFields, rows: DraftRow[]) => void }
)
type Form = Written & { due: string | null; assignee: string | null; /** Null until a person chooses: then it is guessed. */ list: ListId | null; repeat: Repeat | null; hours: string[]; note: string }
type Panel = 'when' | 'remind' | 'who' | 'more' | 'products' | 'voice'

/** A new task that was closed before it was saved, until the app is closed. */
const unsaved = perHome<Form | null>(null)

const dayLabel = (due: string | null) => (!due || (daysUntil(due) > 1 && daysUntil(due) < 7) || daysUntil(due) < 0 ? dueLabel(due) : `${dueLabel(due)}, ${weekday(due)}`)

const Row = ({ icon, label, value, onOpen }: { icon: IconName; label: string; value: string; onOpen: () => void }) => (
  <button type="button" aria-haspopup="dialog" onClick={onOpen} className="press flex h-[54px] w-full items-center gap-3 px-3.5 text-left">
    <Icon name={icon} size={22} className="shrink-0 text-pine" />
    <span className="shrink-0 font-extrabold">{label}</span>
    <span className="min-w-0 flex-1 truncate text-right font-bold text-soft">{value}</span>
    <Icon name="back" size={17} weight={2.8} className="shrink-0 rotate-180 text-soft" />
  </button>
)

/** One thing to do, or a list of them with rows. */
export function TaskSheet({ onClose, picking = false, ...props }: Props) {
  const { task } = props
  const isNew = !task
  const { data, me, add, edit, remove, say } = useStore()
  const { saveRows, undoSave, inPazarNote } = useTaskRows()
  const { rowsFrom } = useRowProducts()
  const router = useRouter()
  const own = props.onSave ? undefined : props.task
  const today = todayIso()
  const blank: Form = { many: false, name: '', rows: [], line: '', due: today, assignee: me, list: null, repeat: null, hours: [], note: '' }
  const [form, setForm] = useState<Form>(() => {
    if (!task) {
      const old = unsaved.get()
      return old ? { ...old, due: old.due && old.due < today ? today : old.due } : blank
    }
    const rows = props.rows ?? (own ? seenRows(data, own.id).map(({ row, item, done }) => ({ ...row, done, product: item ? productOf(item) : row.product })) : [])
    const many = rows.length > 0
    return { many, name: many ? task.title : '', rows, line: many ? '' : task.title, due: task.due, assignee: task.assignee, list: task.list, repeat: task.repeat, hours: task.remind.map(hourOf), note: task.note }
  })
  const [goesOn, setGoesOn] = useState(() => !task && !!unsaved.get())
  const [panel, setPanel] = useState<Panel | null>(picking ? 'products' : null)
  const { rows, line, due, assignee, repeat, hours, note } = form
  const set = (part: Partial<Form>) => setForm((old) => ({ ...old, ...part }))
  const setRows: ChangeRows = (change) => setForm((old) => withRows(old, change, isNew))
  const many = isList(form)
  const list = form.list ?? (rows.some((r) => r.product) ? 'home' : guessList([line, ...rows.map((r) => r.title)].join(' ')))
  const things = many ? [] : thingsIn(readDay(line).title)

  const saved = useRef(false)
  useEffect(() => {
    if (isNew && !saved.current) unsaved.keep(openHome(), rows.length || line.trim() || form.name.trim() ? form : null)
  }, [isNew, form, rows, line])

  const [problem, setProblem] = useState('')
  const voice = useVoice({
    onProblem: setProblem,
    onDone: (said) => {
      giveVoice(said)
      router.push(AI_TASKS)
    },
  })
  const speak = () => {
    setProblem('')
    setPanel('voice')
    void voice.start()
  }

  const type = (value: string) => {
    const day = isNew && !many ? readDay(value).due : undefined
    set(day ? { line: value, due: day } : { line: value })
  }
  const save = async () => {
    const what = toSave(form, isNew, due)
    if (!what) {
      say(many ? 'Добави поне един ред.' : 'Напиши какво има за правене.')
      return false
    }
    const all = what.rows
    const row = { title: what.title, due, assignee, list, repeat, note: note.trim(), remind: due ? cleanHours(hours) : [] }
    if (props.onSave) {
      props.onSave(row, all)
      return true
    }
    if (own) {
      if (!(await edit('tasks', own.id, row))) return false
      const { ok, made } = await saveRows({ id: own.id, due }, all)
      if (ok && made.length) say(`Записано.${inPazarNote(made)}`)
      return ok
    }
    const id = await add('tasks', row)
    if (!id) return false
    if (all.length) unfolded.set(id, true)
    const { ok, made } = all.length ? await saveRows({ id, due }, all) : { ok: true, made: [] }
    // Without its rows a list is nothing; the sheet stays open to try again.
    if (!ok) return remove('tasks', id).then(() => false)
    saved.current = true
    unsaved.keep(openHome(), null)
    say(`${due ? `Записано: ${dueLabel(due).toLowerCase()}` : 'Записано без дата'}${made.length ? `.${inPazarNote(made)}` : ''}`, () => undoSave(id, made))
    return true
  }

  const close = () => setPanel(null)
  const who = assignee === null ? 'Заедно' : assignee === me ? 'Аз' : (data.members.find((m) => m.user_id === assignee)?.name ?? '')
  return (
    <Sheet title={panel === 'voice' ? (problem ? 'Не те чух' : 'Слушам те') : isNew ? 'Какво има за правене?' : many ? 'Списък' : 'Задача'} onClose={onClose}>
      {panel === 'voice' ? (
        <Listening voice={voice} problem={problem} onAgain={() => setProblem('')} onBack={close} />
      ) : (
        <SheetForm label={many ? 'Запиши списъка' : 'Запиши'} save={save} remove={own && (() => remove('tasks', own.id))}>
          {goesOn && (
            <p className="note -mt-2 flex items-center justify-between gap-3">
              Продължаваш започнатото.
              <button type="button" onClick={() => { setForm(blank); setGoesOn(false) }} className="press h-11 shrink-0 px-2 font-extrabold text-pine">Отначало</button>
            </p>
          )}
          <RowsEditor value={form} isNew={isNew} autoName={listName(due)} onRows={setRows} onName={(name) => set({ name })} onLine={type} onNext={() => setForm((old) => nextLine(old, isNew))} onPick={() => setPanel('products')} onSpeak={isNew ? speak : undefined} />
          {things.length > 1 && (
            <button type="button" onClick={async () => { const more = await rowsFrom(things); set({ many: true, name: '', line: '', rows: more }) }} className="soft-btn unfold flex h-11 items-center gap-2 justify-self-start pr-4 pl-3 text-[16px]"><Icon name="tasks" size={20} weight={2.4} />Раздели на {rowCount(things.length)}</button>
          )}
          <div className="divide-y-2 divide-white overflow-hidden rounded-[22px] bg-ground">
            <Row icon="calendar" label="Кога" value={dayLabel(due)} onOpen={() => setPanel('when')} />
            <Row icon="bell" label="Напомняне" value={(due && hoursLabel(cleanHours(hours))) || 'Няма'} onOpen={() => setPanel('remind')} />
            <Row icon="people" label="Кой" value={who} onOpen={() => setPanel('who')} />
            <Row icon="dots" label="Още" value={[LISTS[list], repeat && EVERY[repeat].toLowerCase(), note.trim() && 'бележка'].filter(Boolean).join(', ')} onOpen={() => setPanel('more')} />
          </div>
        </SheetForm>
      )}
      {/* Outside the form: their own forms and buttons must not save the task. */}
      {panel === 'when' && <WhenPopup due={due} onPick={(day) => set({ due: day })} onClose={close} />}
      {/* A reminder needs a day. */}
      {panel === 'remind' && <RemindPopup hours={due ? hours : []} due={due ?? today} assignee={assignee} onPick={(next) => set(next.length ? { hours: next, due: due ?? today } : { hours: next })} onClose={close} />}
      {panel === 'who' && <WhoPopup assignee={assignee} onPick={(id) => set({ assignee: id })} onClose={close} />}
      {panel === 'more' && <MorePopup value={{ list, repeat, note }} products={rows.some((r) => r.product)} onPick={(more) => set({ repeat: more.repeat, note: more.note, ...(more.list === list ? {} : { list: more.list }) })} onClose={close} />}
      {panel === 'products' && <PickProducts rows={rows} onRows={setRows} onClose={close} />}
    </Sheet>
  )
}
