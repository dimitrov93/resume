'use client'

import { Sheet } from '@/components/ui'
import { MAIN_LIST, itemsOnList } from '@/lib/items'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import { useDropList } from '@/lib/useDropList'

/** Asks before a list is deleted; the main one (null) is only emptied. */
export function DropList({ id, onDropped, onClose }: { id: string | null; onDropped?: () => void; onClose: () => void }) {
  const { data } = useStore()
  const dropList = useDropList()
  const items = itemsOnList(data, id)
  const name = data.shopping_lists.find((l) => l.id === id)?.name ?? MAIN_LIST
  const close = (e: React.MouseEvent) => (e.currentTarget as HTMLElement).closest('dialog')?.close()
  const nothing = !id && !items.length
  const inIt = items.length > 3 ? `${items.slice(0, 3).map((s) => s.name).join(', ')} и още ${items.length - 3}` : items.map((s) => s.name).join(', ')
  return (
    <Sheet title={id ? `Изтриване на „${name}“?` : nothing ? `„${name}“ е празен` : `Изпразване на „${name}“?`} onClose={onClose}>
      {items.length > 0 && <p><b className="font-extrabold">{products(items.length)}:</b> {inIt}</p>}
      {id && !items.length && <p>Списъкът е празен.</p>}
      {!id && <p className="note mt-1">Това е основният списък, той винаги остава.</p>}
      <div className="mt-5 flex gap-2.5">
        <button onClick={close} className="soft-btn h-14 flex-1 text-[18px]">{nothing ? 'Добре' : 'Отказ'}</button>
        {!nothing && (
          <button
            onClick={(e) => {
              dropList(id)
              onDropped?.()
              close(e)
            }}
            className="press h-14 flex-1 rounded-[20px] bg-late text-[18px] font-black text-white"
          >
            {id ? 'Изтрий' : 'Изпразни'}
          </button>
        )}
      </div>
    </Sheet>
  )
}
