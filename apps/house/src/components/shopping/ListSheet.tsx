'use client'

import { useState } from 'react'
import { Field, Sheet, SheetForm } from '@/components/ui'
import { useStore } from '@/lib/store'
import { cap } from '@/lib/text'
import type { ShoppingList } from '@/lib/types'

/** Names a list, a new one or one that is there. */
export function ListSheet({ list, onOpen, onClose }: { list?: ShoppingList; onOpen: (id: string | null) => void; onClose: () => void }) {
  const { add, edit, remove, say } = useStore()
  const [name, setName] = useState(list?.name ?? '')
  const save = async () => {
    const clean = cap(name.trim())
    if (!clean) {
      say('Напиши име на списъка.')
      return false
    }
    if (list) return edit('shopping_lists', list.id, { name: clean })
    const id = await add('shopping_lists', { name: clean })
    if (id) onOpen(id)
    return !!id
  }
  const drop = async () => {
    const ok = await remove('shopping_lists', list!.id)
    if (ok) onOpen(null)
    return ok
  }
  return (
    <Sheet title={list ? 'Списък' : 'Нов списък'} onClose={onClose}>
      <SheetForm save={save} remove={list && drop}>
        <Field label="Име" autoFocus={!list} placeholder="например Нова година" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        {list && <p className="note">Ако изтриеш списъка, се махат и продуктите в него.</p>}
      </SheetForm>
    </Sheet>
  )
}
