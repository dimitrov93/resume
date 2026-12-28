'use client'

import { useEffect, useState } from 'react'
import { ReceiptPhotos } from '@/components/receipts/ReceiptPhotos'
import { StoreName } from '@/components/shopping/ItemList'
import { Loading, Sheet, confirmDelete } from '@/components/ui'
import { tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import type { ShoppingItem, Trip } from '@/lib/types'
import { paidOr, showAmount, showMoney } from '@/lib/units'

/** What was bought in one finished shopping. */
export function TripSheet({ trip, onAgain, onClose }: { trip: Trip; onAgain: (items: ShoppingItem[]) => void; onClose: () => void }) {
  const { remove, dropDocument } = useStore()
  const [items, setItems] = useState<ShoppingItem[] | 'failed' | null>(null)
  useEffect(() => {
    let gone = false
    void supabase.from('shopping').select('*').eq('trip_id', trip.id).order('created_at').then(({ data, error }) => { if (!gone) setItems(error ? 'failed' : (data as ShoppingItem[])) })
    return () => {
      gone = true
    }
  }, [trip.id])
  const drop = async () => {
    if (!(await remove('shopping_trips', trip.id))) return false
    await Promise.all(trip.receipt.map(dropDocument))
    return true
  }
  return (
    <Sheet title={trip.name} onClose={onClose}>
      <p className="-mt-3 mb-3 text-soft">{tripDay(trip.finished_at)}{trip.total !== null && `, ${trip.receipt.length ? '' : 'около '}${showMoney(trip.total)}`}</p>
      {items === 'failed' ? (
        <p>Продуктите не се заредиха. Провери връзката.</p>
      ) : !items ? (
        <Loading className="h-40 rounded-[18px] bg-ground" />
      ) : (
        <>
          <ul>
            {items.map((i) => {
              const cost = paidOr(i)
              return (
                <li key={i.id} className="flex min-h-12 items-center gap-3 py-1.5">
                  <span className="min-w-0 flex-1 font-extrabold break-words">{i.name}<StoreName chains={i.chains} /></span>
                  <span className="note shrink-0 text-right"><b className="block text-ink">{showAmount(i.amount, i.unit)}</b>{cost !== null && showMoney(cost)}</span>
                </li>
              )
            })}
          </ul>
          {trip.receipt.length > 0 && <ReceiptPhotos paths={trip.receipt} />}
          {items.length > 0 && <button onClick={() => onAgain(items)} className="main-btn mt-4">Купи пак</button>}
        </>
      )}
      <button className="delete-btn mt-2" onClick={(e) => { const dialog = e.currentTarget.closest('dialog'); if (confirmDelete('Да го изтрия ли от историята?')) void drop().then((ok) => ok && dialog?.close()) }}>
        Изтрий от историята
      </button>
    </Sheet>
  )
}
