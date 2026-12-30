'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { CHAINS } from '@/lib/catalog'
import { hasProduct, logoOf, textRow, wishFrom, type DraftRow, type RowProduct } from '@/lib/taskRows'
import { costOf, showAmount, showMoney } from '@/lib/units'
import { useRowProducts } from '@/lib/useRowProducts'

export type ChangeRows = (change: (rows: DraftRow[]) => DraftRow[]) => void
const aboutProduct = (p: RowProduct) => {
  const store = logoOf(p)
  const cost = costOf(p)
  return [store && CHAINS[store], showAmount(p.amount, p.unit), cost !== null && showMoney(cost)].filter(Boolean).join(', ')
}
const Mark = ({ product }: { product: RowProduct | null }) => {
  const store = product && logoOf(product)
  return store ? <StoreLogo chain={store} size={30} /> : <Icon name={product ? 'basket' : 'check'} size={20} weight={2.6} className="mx-[5px] shrink-0 text-edge" />
}

/** The rows of a list while it is written: text, or a product from Пазар. `line` is what is not added yet. */
export function RowsEditor({ rows, onRows, line, onLine, onPick }: { rows: DraftRow[]; onRows: ChangeRows; line: string; onLine: (line: string) => void; onPick: () => void }) {
  const { look, rowOf } = useRowProducts()
  const [found, setFound] = useState<{ line: string; product: RowProduct } | null>(null)
  const latest = useRef(look)
  useEffect(() => { latest.current = look })
  const words = line.trim()
  useEffect(() => {
    if (words.length < 3) return
    let stale = false
    const timer = setTimeout(async () => {
      const product = await latest.current(wishFrom(words))
      if (!stale && product) setFound({ line: words, product })
    }, 350)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [words])
  const hint = found?.line === words && !hasProduct(rows, found.product) ? found.product : null

  const input = useRef<HTMLInputElement>(null)
  const add = (row: DraftRow) => {
    onRows((old) => [...old, row])
    onLine('')
    input.current?.focus()
  }
  return (
    <div className="rounded-[22px] bg-ground py-1 pr-1.5 pl-3.5">
      <ul aria-label="Редове">
        {rows.map((r) => (
          <li key={r.id} className="unfold flex min-h-[50px] items-center gap-2.5 border-b-2 border-white">
            <Mark product={r.product} />
            <span className="min-w-0 flex-1 py-1">
              {r.product ? <span className="block font-extrabold break-words">{r.title}</span> : <input aria-label="Ред" maxLength={200} value={r.title} onChange={(e) => onRows((old) => old.map((o) => (o.id === r.id ? { ...o, title: e.target.value } : o)))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())} className="h-10 w-full rounded-lg bg-transparent font-extrabold" />}
              {r.product && <span className="note block break-words">{aboutProduct(r.product)}</span>}
            </span>
            <button type="button" aria-label={`Махни ${r.title}`} onClick={() => onRows((old) => old.filter((o) => o.id !== r.id))} className="press grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} weight={2.8} /></button>
          </li>
        ))}
      </ul>
      <div className="flex min-h-14 items-center gap-1.5">
        <input
          ref={input}
          aria-label="Нов ред"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={200}
          value={line}
          onChange={(e) => onLine(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            // Enter is for the next row, not for saving the task.
            e.preventDefault()
            if (words) add(textRow(words))
          }}
          placeholder="Добави ред"
          className="h-11 min-w-0 flex-1 rounded-lg bg-transparent pl-1 font-bold placeholder:text-soft"
        />
        {words ? (
          <button type="button" aria-label="Добави реда" onClick={() => add(textRow(words))} className="soft-btn grid size-11 shrink-0 place-items-center"><Icon name="plus" size={22} weight={3} /></button>
        ) : (
          <button type="button" onClick={onPick} className="soft-btn flex h-11 shrink-0 items-center gap-1.5 pr-3.5 pl-2.5 text-[16px]"><Icon name="basket" size={20} weight={2.4} />От Пазар</button>
        )}
      </div>
      {hint && (
        <button type="button" onClick={() => add(rowOf(hint))} className="press unfold mb-1.5 flex min-h-[52px] w-[calc(100%-8px)] items-center gap-2.5 rounded-2xl bg-white px-2.5 py-1.5 text-left">
          <Mark product={hint} />
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold break-words">{hint.name}</span>
            <span className="note block break-words">Като продукт в Пазар: {aboutProduct(hint)}</span>
          </span>
          <Icon name="plus" size={22} weight={2.8} className="shrink-0 text-pine" />
        </button>
      )}
    </div>
  )
}
