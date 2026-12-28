'use client'

import { boughtAt, sumOf, toItems, type Receipt } from './receipt'
import { useStore } from './store'

/** Saves a receipt as a finished shopping, with its photos. `instead`: the shopping from a list that it takes the place of. */
export function useSaveReceipt() {
  const { add, addMany, remove, putDocument, dropDocument, say } = useStore()

  return async (receipt: Receipt, photos: File[], instead: string | null): Promise<boolean> => {
    const paths = await Promise.all(photos.map((p) => putDocument(p, p.type)))
    const saved = paths.filter((p) => p !== null)
    const undo = () => Promise.all(saved.map(dropDocument))
    if (saved.length < photos.length) {
      await undo()
      say('Снимката не се качи. Провери връзката и опитай пак.')
      return false
    }
    const trip = await add('shopping_trips', {
      name: receipt.store || 'Касова бележка',
      finished_at: boughtAt(receipt),
      items: receipt.lines.length,
      total: receipt.total ?? sumOf(receipt.lines),
      receipt: saved,
    })
    if (!trip) {
      await undo()
      return false
    }
    if (!(await addMany('shopping', toItems(receipt, trip)))) {
      await remove('shopping_trips', trip)
      await undo()
      return false
    }
    // Last, so nothing is lost when the receipt could not be saved.
    if (instead) await remove('shopping_trips', instead)
    return true
  }
}
