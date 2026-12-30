'use client'

import { useState } from 'react'
import { GarageTile } from '@/components/cars/GarageTile'
import { BillsTile } from '@/components/house/BillsTile'
import { DocSheet } from '@/components/house/DocSheet'
import { NoteSheet } from '@/components/house/NoteSheet'
import { SHELVES, type ShelfId } from '@/components/house/shelves'
import { KidsTile } from '@/components/kids/KidsTile'
import { PetsTile } from '@/components/pets/PetsTile'
import { TradeMenu } from '@/components/house/TradePick'
import { TRADES, tradeOf } from '@/components/house/trades'
import { Icon } from '@/components/Icon'
import { AddButton, Tile, TwoLines } from '@/components/ui'
import { inDays, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { Doc, Note, Trade } from '@/lib/types'

export default function HouseholdPage() {
  const { data, documentUrl, say } = useStore()
  const [shelf, setShelf] = useState<ShelfId>('documents')
  const [trade, setTrade] = useState<Trade | null>(null)
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<'new' | { note: Note } | { doc: Doc } | null>(null)
  const close = () => setSheet(null)
  const find = q.trim().toLowerCase()
  const matches = (...parts: string[]) => parts.join(' ').toLowerCase().includes(find)

  const people = data.notes.filter((n) => n.shelf === 'people')
  const picking = !find && shelf === 'people'
  const about = (n: Note) => (n.shelf === 'people' && n.trade ? TRADES[n.trade].label : '')
  const notes = find
    ? data.notes.filter((n) => matches(n.title, n.value, n.phone, about(n), SHELVES[n.shelf].label))
    : picking
      ? people.filter((n) => !trade || tradeOf(n) === trade)
      : data.notes.filter((n) => n.shelf === shelf)
  const docs = data.documents.filter((d) => (find ? matches(d.title, SHELVES.documents.label) : shelf === 'documents'))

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
          <BillsTile />
          <GarageTile />
          <PetsTile />
          <KidsTile />
        </div>
      )}
      <div className="mt-5 mb-2 flex min-h-[26px] items-center justify-between gap-3">
        <h2 className="mx-1">{find ? 'Намерено' : SHELVES[shelf].label}</h2>
        {picking && <TradeMenu people={people} value={trade} onPick={setTrade} />}
      </div>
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
              <button onClick={() => setSheet({ note: n })} className="press flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
                {n.shelf === 'people' && <Tile icon={TRADES[tradeOf(n)].icon} tint={TRADES[tradeOf(n)].tint} />}
                <TwoLines title={n.title} note={[about(n), n.value].filter(Boolean).join(', ')} />
              </button>
              {n.phone && <a href={`tel:${n.phone.replace(/[^\d+]/g, '')}`} aria-label={`Обади се на ${n.title}`} className="soft-btn grid h-11 shrink-0 place-items-center px-4 text-[15px]">Обади се</a>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mx-1 text-soft">{find ? 'Няма такова нещо записано. Пробвай с друга дума.' : picking && trade && people.length ? `Още няма майстор за „${TRADES[trade].label}“. Добави го с плюса.` : SHELVES[shelf].empty}</p>
      )}

      {!find && <AddButton label={`Добави: ${SHELVES[shelf].label}`} onClick={() => setSheet('new')} />}
      {sheet === 'new' && (shelf === 'documents' ? <DocSheet onClose={close} /> : <NoteSheet shelf={shelf} trade={trade} onClose={close} />)}
      {sheet && sheet !== 'new' && 'doc' in sheet && <DocSheet doc={sheet.doc} onClose={close} />}
      {sheet && sheet !== 'new' && 'note' in sheet && <NoteSheet shelf={sheet.note.shelf} note={sheet.note} onClose={close} />}
    </main>
  )
}
