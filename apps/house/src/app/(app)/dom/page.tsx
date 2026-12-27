'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { People } from '@/components/People'
import { AddButton, Field, Sheet, SheetForm } from '@/components/ui'
import { inDays, shortDate, todayIso } from '@/lib/dates'
import { shrink } from '@/lib/files'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import type { Doc, Note, Shelf } from '@/lib/types'

type ShelfId = Shelf | 'documents'
const SHELVES: Record<ShelfId, { label: string; icon: IconName; tint: string; empty: string; hint: string }> = {
  sizes: { label: 'Размери и кодове', icon: 'ruler', tint: 'bg-honey-tint text-honey-ink', empty: 'Код на боята, филтри, крушки: всичко, което се забравя в магазина.', hint: 'например боя в коридора' },
  people: { label: 'Майстори', icon: 'phone', tint: 'bg-leaf-tint text-leaf-ink', empty: 'Запишете кой за какво се търси, с телефон.', hint: 'например водопроводчик' },
  documents: { label: 'Документи', icon: 'file', tint: 'bg-sky-tint text-sky-ink', empty: 'Снимайте или качете PDF. После го отваряте оттук.', hint: 'например застраховка' },
  readings: { label: 'Показания', icon: 'bolt', tint: 'bg-coral-tint text-coral-ink', empty: 'Вода и ток по дати.', hint: 'например вода' },
}

function NoteSheet({ shelf, note, onClose }: { shelf: Shelf; note?: Note; onClose: () => void }) {
  const { add, edit, remove, say } = useStore()
  const [title, setTitle] = useState(note?.title ?? '')
  const [value, setValue] = useState(note?.value ?? '')
  const [phone, setPhone] = useState(note?.phone ?? '')
  const [date, setDate] = useState(note?.noted_on ?? (shelf === 'readings' ? todayIso() : ''))
  const save = async () => {
    if (!title.trim()) {
      say('Напиши име.')
      return false
    }
    const row = { shelf, title: title.trim(), value: value.trim(), phone: phone.trim(), noted_on: date || null }
    return note ? edit('notes', note.id, row) : !!(await add('notes', row))
  }
  return (
    <Sheet title={SHELVES[shelf].label} onClose={onClose}>
      <SheetForm save={save} remove={note && (() => remove('notes', note.id))}>
        <Field label="Име" autoFocus={!note} placeholder={SHELVES[shelf].hint} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label={shelf === 'people' ? 'Бележка' : shelf === 'readings' ? 'Показание' : 'Размер или код'} maxLength={200} value={value} onChange={(e) => setValue(e.target.value)} />
        {shelf === 'people' && <Field label="Телефон" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}
        {shelf === 'readings' && <Field label="Дата" type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
      </SheetForm>
    </Sheet>
  )
}

function DocSheet({ doc, onClose }: { doc?: Doc; onClose: () => void }) {
  const { add, edit, remove, putDocument, dropDocument, say } = useStore()
  const [title, setTitle] = useState(doc?.title ?? '')
  const [expires, setExpires] = useState(doc?.expires_on ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [sending, setSending] = useState(false)

  const save = async () => {
    const row = { title: title.trim(), expires_on: expires || null }
    if (!row.title) {
      say('Напиши име на документа.')
      return false
    }
    if (doc) return edit('documents', doc.id, row)
    if (!file) {
      say('Избери снимка или PDF.')
      return false
    }
    setSending(true)
    try {
      const small = await shrink(file)
      const type = small.type || 'application/pdf'
      const path = await putDocument(small, type)
      if (!path) {
        say('Файлът не се качи. Трябва да е PDF или снимка до 20 MB.')
        return false
      }
      const id = await add('documents', { ...row, path, mime: type, size: small.size })
      if (!id) await dropDocument(path)
      return !!id
    } finally {
      setSending(false)
    }
  }
  const drop = async () => {
    if (!(await dropDocument(doc!.path))) {
      say('Не се изтри. Провери връзката и опитай пак.')
      return false
    }
    return remove('documents', doc!.id)
  }
  return (
    <Sheet title={doc ? 'Документ' : 'Нов документ'} onClose={onClose}>
      <SheetForm save={save} remove={doc && drop}>
        <Field label="Име" placeholder={SHELVES.documents.hint} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
        {!doc && (
          <label className="grid gap-1.5">
            <span className="text-[15px] font-extrabold">Снимка или PDF</span>
            <input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="w-full text-[16px] file:mr-3 file:h-12 file:rounded-2xl file:border-0 file:bg-mist file:px-4 file:font-extrabold file:text-pine" />
          </label>
        )}
        <Field label="Изтича на (ако има срок)" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
        {sending && <p role="status" className="text-soft">Качва се…</p>}
      </SheetForm>
    </Sheet>
  )
}

export default function HouseholdPage() {
  const { data, local, documentUrl, say } = useStore()
  const [shelf, setShelf] = useState<ShelfId>('documents')
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<'new' | { note: Note } | { doc: Doc } | null>(null)
  const close = () => setSheet(null)
  const find = q.trim().toLowerCase()
  const matches = (...parts: string[]) => parts.join(' ').toLowerCase().includes(find)

  const notes = data.notes.filter((n) => (find ? matches(n.title, n.value, n.phone, SHELVES[n.shelf].label) : n.shelf === shelf))
  const docs = data.documents.filter((d) => (find ? matches(d.title, SHELVES.documents.label) : shelf === 'documents'))
  if (!find && shelf === 'readings') notes.sort((a, b) => (b.noted_on ?? '').localeCompare(a.noted_on ?? ''))

  const openDoc = async (doc: Doc) => {
    // Opened before the request, because phones block windows opened after a wait.
    const tab = window.open('', '_blank')
    const url = await documentUrl(doc.path)
    if (!url) {
      tab?.close()
      return say('Документът не се отвори. Провери връзката.')
    }
    if (tab) tab.location.href = url
    else window.location.assign(url)
  }

  return (
    <main className="page">
      <h1 className="mx-1 mb-3.5">Дом</h1>
      <input type="search" aria-label="Търсене" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Боя, гаранция, водопроводчик…" className="field" />
      {!find && (
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          {(Object.keys(SHELVES) as ShelfId[]).map((id) => (
            <button key={id} aria-pressed={shelf === id} onClick={() => setShelf(id)} className={`press flex min-h-[104px] flex-col justify-between gap-1 rounded-[24px] p-3.5 text-left font-extrabold ${shelf === id ? 'bg-pine text-white' : SHELVES[id].tint}`}>
              <Icon name={SHELVES[id].icon} size={32} weight={2} />
              {SHELVES[id].label}
            </button>
          ))}
        </div>
      )}
      <h2 className="mx-1 mt-5 mb-2">{find ? 'Намерено' : SHELVES[shelf].label}</h2>
      {docs.length + notes.length ? (
        <ul className="rounded-[24px] bg-white px-4 py-1.5">
          {docs.map((d) => (
            <li key={d.id} className="flex min-h-[62px] items-center gap-3">
              <button onClick={() => setSheet({ doc: d })} className="press min-w-0 flex-1 py-2 text-left">
                <span className="block font-extrabold break-words">{d.title}</span>
                {d.expires_on && <span className="block text-[15px] leading-5 text-soft">До {shortDate(d.expires_on)} ({inDays(d.expires_on)})</span>}
              </button>
              <button onClick={() => void openDoc(d)} aria-label={`Отвори ${d.title}`} className="press h-11 shrink-0 rounded-2xl bg-mist px-4 text-[15px] font-extrabold text-pine">Отвори</button>
            </li>
          ))}
          {notes.map((n) => (
            <li key={n.id} className="flex min-h-[62px] items-center gap-3">
              <button onClick={() => setSheet({ note: n })} className="press min-w-0 flex-1 py-2 text-left">
                <span className="block font-extrabold break-words">{n.title}</span>
                <span className="block text-[15px] leading-5 break-words text-soft">{[n.value, n.noted_on && shortDate(n.noted_on)].filter(Boolean).join(', ')}</span>
              </button>
              {n.phone && <a href={`tel:${n.phone.replace(/[^\d+]/g, '')}`} aria-label={`Обади се на ${n.title}`} className="press grid h-11 shrink-0 place-items-center rounded-2xl bg-mist px-4 text-[15px] font-extrabold text-pine">Обади се</a>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mx-1 text-soft">{find ? 'Няма такова нещо записано. Пробвай с друга дума.' : SHELVES[shelf].empty}</p>
      )}
      {!local && !find && <People />}
      {local ? (
        <p className="mx-1 mt-8 text-[15px] leading-5 text-soft">
          Записаното е само на това устройство. <Link href="/vlez" className="font-extrabold text-pine underline underline-offset-4">Влез с профил</Link>, за да е общо.
        </p>
      ) : (
        <button onClick={() => void supabase.auth.signOut({ scope: 'local' })} className="mt-8 ml-1 h-11 font-extrabold text-soft">Излез от профила</button>
      )}

      {!find && <AddButton label={`Добави: ${SHELVES[shelf].label}`} onClick={() => setSheet('new')} />}
      {sheet === 'new' && (shelf === 'documents' ? <DocSheet onClose={close} /> : <NoteSheet shelf={shelf} onClose={close} />)}
      {sheet && sheet !== 'new' && 'doc' in sheet && <DocSheet doc={sheet.doc} onClose={close} />}
      {sheet && sheet !== 'new' && 'note' in sheet && <NoteSheet shelf={sheet.note.shelf} note={sheet.note} onClose={close} />}
    </main>
  )
}
