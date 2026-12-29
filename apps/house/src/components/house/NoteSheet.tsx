'use client'

import { useState } from 'react'
import { SHELVES } from '@/components/house/shelves'
import { TradeField } from '@/components/house/TradePick'
import { Field, Sheet, SheetForm } from '@/components/ui'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { Note, Shelf, Trade } from '@/lib/types'

export function NoteSheet({ shelf, note, trade: first = null, onClose }: { shelf: Shelf; note?: Note; /** The kind a new repairer starts with. */ trade?: Trade | null; onClose: () => void }) {
  const { add, edit, remove, say } = useStore()
  const [title, setTitle] = useState(note?.title ?? '')
  const [value, setValue] = useState(note?.value ?? '')
  const [phone, setPhone] = useState(note?.phone ?? '')
  const [date, setDate] = useState(note?.noted_on ?? (shelf === 'readings' ? todayIso() : ''))
  const [trade, setTrade] = useState(note ? (note.trade ?? null) : first)
  const save = async () => {
    if (!title.trim()) {
      say('Напиши име.')
      return false
    }
    const row = { shelf, title: title.trim(), value: value.trim(), phone: phone.trim(), noted_on: date || null, ...(shelf === 'people' && { trade }) }
    return note ? edit('notes', note.id, row) : !!(await add('notes', row))
  }
  return (
    <Sheet title={SHELVES[shelf].label} onClose={onClose}>
      <SheetForm save={save} remove={note && (() => remove('notes', note.id))}>
        <Field label="Име" autoFocus={!note} placeholder={SHELVES[shelf].hint} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        {shelf === 'people' && <TradeField value={trade} onPick={setTrade} />}
        <Field label={shelf === 'people' ? 'Бележка' : shelf === 'readings' ? 'Показание' : 'Размер или код'} maxLength={200} value={value} onChange={(e) => setValue(e.target.value)} />
        {shelf === 'people' && <Field label="Телефон" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}
        {shelf === 'readings' && <Field label="Дата" type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
      </SheetForm>
    </Sheet>
  )
}
