'use client'

import { useState } from 'react'
import { Install } from '@/components/app/Install'
import { DocSheet } from '@/components/house/DocSheet'
import { NoteSheet } from '@/components/house/NoteSheet'
import { People } from '@/components/house/People'
import { SHELVES, type ShelfId } from '@/components/house/shelves'
import { Icon } from '@/components/Icon'
import { AddButton, TwoLines } from '@/components/ui'
import { inDays, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { keysOf } from '@/lib/text'
import type { Doc, Note } from '@/lib/types'

export default function HouseholdPage() {
  const { data, documentUrl, say } = useStore()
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
          {keysOf(SHELVES).map((id) => (
            <button key={id} aria-pressed={shelf === id} onClick={() => setShelf(id)} className={`press flex min-h-[104px] flex-col justify-between gap-1 rounded-[24px] p-3.5 text-left font-extrabold ${shelf === id ? 'bg-pine text-white' : SHELVES[id].tint}`}>
              <Icon name={SHELVES[id].icon} size={32} weight={2} />
              {SHELVES[id].label}
            </button>
          ))}
        </div>
      )}
      <h2 className="mx-1 mt-5 mb-2">{find ? 'Намерено' : SHELVES[shelf].label}</h2>
      {docs.length + notes.length ? (
        <ul className="card px-4 py-1.5">
          {docs.map((d) => (
            <li key={d.id} className="flex min-h-[62px] items-center gap-3">
              <button onClick={() => setSheet({ doc: d })} className="press min-w-0 flex-1 py-2 text-left">
                <TwoLines title={d.title} note={d.expires_on && `До ${shortDate(d.expires_on)} (${inDays(d.expires_on)})`} />
              </button>
              <button onClick={() => void openDoc(d)} aria-label={`Отвори ${d.title}`} className="soft-btn h-11 shrink-0 px-4 text-[15px]">Отвори</button>
            </li>
          ))}
          {notes.map((n) => (
            <li key={n.id} className="flex min-h-[62px] items-center gap-3">
              <button onClick={() => setSheet({ note: n })} className="press min-w-0 flex-1 py-2 text-left">
                <TwoLines title={n.title} note={[n.value, n.noted_on && shortDate(n.noted_on)].filter(Boolean).join(', ')} />
              </button>
              {n.phone && <a href={`tel:${n.phone.replace(/[^\d+]/g, '')}`} aria-label={`Обади се на ${n.title}`} className="soft-btn grid h-11 shrink-0 place-items-center px-4 text-[15px]">Обади се</a>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mx-1 text-soft">{find ? 'Няма такова нещо записано. Пробвай с друга дума.' : SHELVES[shelf].empty}</p>
      )}
      {!find && <People />}
      {!find && <Install />}
      <button onClick={() => void supabase.auth.signOut({ scope: 'local' })} className="mt-8 ml-1 h-11 font-extrabold text-soft">Излез от профила</button>

      {!find && <AddButton label={`Добави: ${SHELVES[shelf].label}`} onClick={() => setSheet('new')} />}
      {sheet === 'new' && (shelf === 'documents' ? <DocSheet onClose={close} /> : <NoteSheet shelf={shelf} onClose={close} />)}
      {sheet && sheet !== 'new' && 'doc' in sheet && <DocSheet doc={sheet.doc} onClose={close} />}
      {sheet && sheet !== 'new' && 'note' in sheet && <NoteSheet shelf={sheet.note.shelf} note={sheet.note} onClose={close} />}
    </main>
  )
}
