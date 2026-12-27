'use client'

import { useState } from 'react'
import { addDays, dueLabel, readDay, todayIso } from '@/lib/dates'
import { guessList } from '@/lib/guess'
import { useStore } from '@/lib/store'
import { LISTS, REPEATS, type ListId, type Repeat, type Task } from '@/lib/types'
import { Avatar } from './Avatar'
import { Chips, Field, Sheet, SheetForm } from './ui'

export function TaskSheet({ task, onClose }: { task?: Task; onClose: () => void }) {
  const { data, me, add, edit, remove, say } = useStore()
  const today = todayIso()
  const [text, setText] = useState(task?.title ?? '')
  const [due, setDue] = useState<string | null>(task ? task.due : today)
  const [assignee, setAssignee] = useState<string | null>(task ? task.assignee : me)
  const [list, setList] = useState<ListId | null>(task?.list ?? null)
  const [repeat, setRepeat] = useState<Repeat | null>(task?.repeat ?? null)
  const [note, setNote] = useState(task?.note ?? '')
  const shownList = list ?? guessList(text)

  const type = (value: string) => {
    setText(value)
    const day = task ? undefined : readDay(value).due
    if (day) setDue(day)
  }
  const save = async () => {
    const title = task ? text.trim() : readDay(text).title
    if (!title) {
      say('Напиши какво има за правене.')
      return false
    }
    const row = { title, due, assignee, list: shownList, repeat, note: note.trim() }
    if (task) return edit('tasks', task.id, row)
    const id = await add('tasks', row)
    if (id) say(due ? `Записано: ${dueLabel(due).toLowerCase()}` : 'Записано без дата', () => void remove('tasks', id))
    return !!id
  }

  const saturday = readDay('събота').due!
  const days = [
    { value: today as string | null, label: 'Днес' },
    { value: addDays(today, 1), label: 'Утре' },
    ...(saturday === addDays(today, 1) ? [] : [{ value: saturday, label: 'Събота' }]),
    { value: null, label: 'Без дата' },
  ]
  return (
    <Sheet title={task ? 'Задача' : 'Какво има за правене?'} onClose={onClose}>
      <SheetForm save={save} remove={task && (() => remove('tasks', task.id))}>
        <input aria-label="Задача" autoFocus={!task} autoComplete="off" maxLength={200} value={text} onChange={(e) => type(e.target.value)} placeholder="например масло в сряда" className="field" />
        <Chips label="Кога" options={days} value={due} onPick={setDue} />
        <Field label="Друга дата" type="date" value={due ?? ''} onChange={(e) => setDue(e.target.value || null)} />
        <Chips
          label="Кой"
          options={[
            ...[...data.members].sort((a) => (a.user_id === me ? -1 : 1)).map((m) => ({ value: m.user_id as string | null, label: m.user_id === me ? 'Аз' : m.name, icon: <Avatar member={m} size={26} /> })),
            { value: null, label: 'Заедно' },
          ]}
          value={assignee}
          onPick={setAssignee}
        />
        <Chips label="Списък" options={(Object.keys(LISTS) as ListId[]).map((value) => ({ value, label: LISTS[value] }))} value={shownList} onPick={setList} />
        <details open={!!(task?.repeat || task?.note)}>
          <summary className="flex h-11 cursor-pointer items-center font-extrabold text-pine">Повторение и бележка</summary>
          <div className="grid gap-4 pt-1">
            <Chips
              label="Повтаря се"
              options={[{ value: null as Repeat | null, label: 'Не се повтаря' }, ...(Object.keys(REPEATS) as Repeat[]).map((value) => ({ value, label: REPEATS[value] }))]}
              value={repeat}
              onPick={setRepeat}
            />
            <Field label="Бележка" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          </div>
        </details>
      </SheetForm>
    </Sheet>
  )
}
