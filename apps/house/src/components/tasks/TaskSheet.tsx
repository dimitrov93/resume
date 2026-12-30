'use client'

import { useState } from 'react'
import { addDays, dueLabel, readDay, todayIso } from '@/lib/dates'
import { guessList } from '@/lib/guess'
import { unfolded } from '@/lib/lately'
import { cleanHours, hourOf } from '@/lib/remind'
import { useStore } from '@/lib/store'
import { listName, productOf, rowCount, seenRows, textRow, thingsIn, type DraftRow } from '@/lib/taskRows'
import { optionsOf } from '@/lib/text'
import { LISTS, REPEATS, type ListId, type Repeat, type Task, type TaskFields } from '@/lib/types'
import { useRowProducts } from '@/lib/useRowProducts'
import { useTaskRows } from '@/lib/useTaskRows'
import { Avatar } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { PickProducts } from '@/components/tasks/PickProducts'
import { Reminders } from '@/components/tasks/Reminders'
import { RowsEditor } from '@/components/tasks/RowsEditor'
import { Chips, Field, Segmented, Sheet, SheetForm } from '@/components/ui'

type Props = { onClose: () => void; /** Opens with the products of Пазар. */ picking?: boolean } & (
  | { task?: Task; rows?: undefined; onSave?: undefined }
  /** A task that is not in the database yet: the changes go to `onSave`. */
  | { task: TaskFields; rows: DraftRow[]; onSave: (row: TaskFields, rows: DraftRow[]) => void }
)

/** One thing to do, or a list of them with rows. */
export function TaskSheet({ onClose, picking: startPicking = false, ...props }: Props) {
  const { task } = props
  const { data, me, add, edit, remove, say } = useStore()
  const { saveRows, undoSave, inPazarNote } = useTaskRows()
  const { rowsFrom } = useRowProducts()
  const own = props.onSave ? undefined : props.task
  const today = todayIso()
  const [text, setText] = useState(task?.title ?? '')
  const [due, setDue] = useState<string | null>(task ? task.due : today)
  const [assignee, setAssignee] = useState<string | null>(task ? task.assignee : me)
  const [list, setList] = useState<ListId | null>(task?.list ?? null)
  const [repeat, setRepeat] = useState<Repeat | null>(task?.repeat ?? null)
  const [hours, setHours] = useState(task?.remind.map(hourOf) ?? [])
  const [note, setNote] = useState(task?.note ?? '')
  const [rows, setRows] = useState<DraftRow[]>(() => props.rows ?? (own ? seenRows(data, own.id).map(({ row, item, done }) => ({ ...row, done, product: item ? productOf(item) : row.product })) : []))
  const [many, setMany] = useState(rows.length > 0)
  const [line, setLine] = useState('')
  const [picking, setPicking] = useState(startPicking)
  const shownList = list ?? (many && rows.some((r) => r.product) ? 'home' : guessList([text, ...(many ? rows.map((r) => r.title) : [])].join(' ')))
  const things = many ? [] : thingsIn(readDay(text).title)

  const type = (value: string) => {
    setText(value)
    const day = task ? undefined : readDay(value).due
    if (day) setDue(day)
  }
  const split = async () => {
    setMany(true)
    setText('')
    setRows([...rows, ...(await rowsFrom(things))])
  }
  const save = async () => {
    // What is written and not added yet counts too.
    const all = many ? [...rows, ...(line.trim() ? [textRow(line)] : [])].filter((r) => r.title.trim()).map((r) => ({ ...r, title: r.title.trim() })) : []
    if (many && !all.length) {
      say('Добави поне един ред.')
      return false
    }
    const title = many ? text.trim() || listName(due) : task ? text.trim() : readDay(text).title
    if (!title) {
      say('Напиши какво има за правене.')
      return false
    }
    const row = { title, due, assignee, list: shownList, repeat, note: note.trim(), remind: due ? cleanHours(hours) : [] }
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
    if (many) unfolded.set(id, true)
    const { ok, made } = all.length ? await saveRows({ id, due }, all) : { ok: true, made: [] }
    // Without its rows a list is nothing; the sheet stays open to try again.
    if (!ok) return remove('tasks', id).then(() => false)
    say(`${due ? `Записано: ${dueLabel(due).toLowerCase()}` : 'Записано без дата'}${made.length ? `.${inPazarNote(made)}` : ''}`, () => undoSave(id, made))
    return true
  }

  const saturday = readDay('събота').due!
  const days = [
    { value: today as string | null, label: 'Днес' },
    { value: addDays(today, 1), label: 'Утре' },
    ...(saturday === addDays(today, 1) ? [] : [{ value: saturday, label: 'Събота' }]),
    { value: null, label: 'Без дата' },
  ]
  return (
    <Sheet title={task ? (many ? 'Списък' : 'Задача') : many ? 'Нов списък' : 'Какво има за правене?'} onClose={onClose}>
      <SheetForm save={save} remove={own && (() => remove('tasks', own.id))}>
        <Segmented label="Вид" options={[{ value: false, label: 'Една задача' }, { value: true, label: 'Списък' }]} value={many} onPick={setMany} />
        <input aria-label={many ? 'Име на списъка' : 'Задача'} autoFocus={!task} autoComplete="off" maxLength={200} value={text} onChange={(e) => type(e.target.value)} placeholder={many ? `Име, например „${listName(due)}“` : 'например масло в сряда'} className="field" />
        {things.length > 1 && (
          <button type="button" onClick={() => void split()} className="soft-btn unfold flex h-11 items-center gap-2 justify-self-start pr-4 pl-3 text-[16px]"><Icon name="tasks" size={20} weight={2.4} />Раздели на {rowCount(things.length)}</button>
        )}
        {many && <RowsEditor rows={rows} onRows={setRows} line={line} onLine={setLine} onPick={() => setPicking(true)} />}
        <Chips label="Кога" options={days} value={due} onPick={setDue} />
        <Field label="Друга дата" type="date" value={due ?? ''} onChange={(e) => setDue(e.target.value || null)} />
        {due && <Reminders hours={hours} due={due} assignee={assignee} onChange={setHours} />}
        <Chips
          label="Кой"
          options={[
            ...[...data.members].sort((a) => (a.user_id === me ? -1 : 1)).map((m) => ({ value: m.user_id as string | null, label: m.user_id === me ? 'Аз' : m.name, icon: <Avatar member={m} size={26} /> })),
            { value: null, label: 'Заедно' },
          ]}
          value={assignee}
          onPick={setAssignee}
        />
        <Chips label="Място" options={optionsOf(LISTS)} value={shownList} onPick={setList} />
        <details open={!!(task?.repeat || task?.note)}>
          <summary className="flex h-11 cursor-pointer items-center font-extrabold text-pine">Повторение и бележка</summary>
          <div className="grid gap-4 pt-1">
            <Chips
              label="Повтаря се"
              options={[{ value: null as Repeat | null, label: 'Не се повтаря' }, ...optionsOf(REPEATS)]}
              value={repeat}
              onPick={setRepeat}
            />
            {many && repeat && rows.some((r) => r.product) && <p className="note">Следващия път редовете са пак неотметнати, а продуктите влизат в Пазар ден по-рано.</p>}
            <Field label="Бележка" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          </div>
        </details>
      </SheetForm>
      {/* Outside the form: its own forms and buttons must not save the task. */}
      {picking && <PickProducts rows={rows} onRows={setRows} onClose={() => setPicking(false)} />}
    </Sheet>
  )
}
