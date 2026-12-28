'use client'

import { useState } from 'react'
import { SHELVES } from '@/components/house/shelves'
import { Field, Sheet, SheetForm } from '@/components/ui'
import { shrink } from '@/lib/files'
import { useStore } from '@/lib/store'
import type { Doc } from '@/lib/types'

export function DocSheet({ doc, onClose }: { doc?: Doc; onClose: () => void }) {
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
