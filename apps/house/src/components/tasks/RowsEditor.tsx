'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { CHAINS } from '@/lib/catalog'
import { hasProduct, isList, logoOf, textRow, wishFrom, type DraftRow, type RowProduct, type Written } from '@/lib/taskRows'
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

/** The product of the stores that the written words may mean; null when there is none or it is already there. */
function useHint(rows: DraftRow[], words: string) {
  const { look } = useRowProducts()
  const [found, setFound] = useState<{ words: string; product: RowProduct } | null>(null)
  const latest = useRef(look)
  useEffect(() => { latest.current = look })
  useEffect(() => {
    if (words.length < 3) return
    let stale = false
    const timer = setTimeout(async () => {
      const product = await latest.current(wishFrom(words))
      if (!stale && product) setFound({ words, product })
    }, 350)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [words])
  return found?.words === words && !hasProduct(rows, found.product) ? found.product : null
}
const Hint = ({ product, onTake }: { product: RowProduct; onTake: () => void }) => (
  <button type="button" onClick={onTake} className="press unfold flex min-h-[52px] w-full items-center gap-2.5 rounded-2xl bg-honey-tint px-2.5 py-1.5 text-left">
    <Mark product={product} />
    <span className="min-w-0 flex-1">
      <span className="block font-extrabold break-words">{product.name}</span>
      <span className="note block break-words">Като продукт в Пазар: {aboutProduct(product)}</span>
    </span>
    <Icon name="plus" size={22} weight={2.8} className="shrink-0 text-pine" />
  </button>
)

/** The field for writing a new row under an open list. What is written stays text; when the stores have such a product, it is offered under the field. */
export function AddLine({ rows, line, onLine, onAdd }: { /** What is already there. */ rows: DraftRow[]; line: string; onLine: (line: string) => void; onAdd: (row: DraftRow) => void }) {
  const { rowOf } = useRowProducts()
  const words = line.trim()
  const hint = useHint(rows, words)
  const input = useRef<HTMLInputElement>(null)
  const add = (row: DraftRow) => {
    onAdd(row)
    onLine('')
    input.current?.focus()
  }
  return (
    <div className="grid gap-1.5">
      <div className="relative">
        <input
          ref={input}
          aria-label="Нов ред"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={200}
          value={line}
          onChange={(e) => onLine(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && words && add(textRow(words))}
          placeholder="Напиши нов ред"
          className="field pr-14! pl-3.5! placeholder:text-soft"
        />
        {/* The field keeps the focus, so that the keyboard stays. Without words it only puts the cursor in the field. */}
        <button type="button" aria-label="Добави реда" onPointerDown={(e) => e.preventDefault()} onClick={() => (words ? add(textRow(words)) : input.current?.focus())} className={`press absolute top-1 right-1 grid size-11 place-items-center rounded-[14px] ${words ? 'bg-pine text-white' : 'bg-mist text-pine'}`}><Icon name="plus" size={22} weight={3} /></button>
      </div>
      {hint && <Hint product={hint} onTake={() => add(rowOf(hint))} />}
    </div>
  )
}

type Props = {
  value: Written
  /** Not saved yet: what is written first becomes a row when there is a second. */
  isNew: boolean
  onRows: ChangeRows
  onName: (name: string) => void
  onLine: (line: string) => void
  onNext: () => void
  onPick: () => void
  onSpeak?: () => void
  autoName: string
}
/** The field of a task. With a second row it is a list: text, or products from Пазар. */
export function RowsEditor({ value, isNew, onRows, onName, onLine, onNext, onPick, onSpeak, autoName }: Props) {
  const { rowOf } = useRowProducts()
  const { rows, line } = value
  const list = isList(value)
  const hint = useHint(rows, list ? line.trim() : '')
  const input = useRef<HTMLInputElement>(null)
  const plain = 'h-12 w-full min-w-0 flex-1 bg-transparent font-bold outline-none placeholder:text-soft'
  return (
    <>
      <div className="rounded-[22px] border-2 border-edge py-0.5 pr-[5px] pl-3.5 focus-within:border-pine">
        {list && (
          <label className="unfold flex items-center gap-2 border-b-2 border-ground text-[15px] text-soft">
            Име
            <input aria-label="Име на списъка" autoComplete="off" maxLength={200} value={value.name} onChange={(e) => onName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())} placeholder={autoName} className={`${plain} text-[17px] font-black text-ink`} />
          </label>
        )}
        <ul aria-label="Редове" className="-ml-1">
          {rows.map((r) => (
            <li key={r.id} className="flex min-h-[50px] items-center gap-2">
              <Mark product={r.product} />
              <span className="min-w-0 flex-1">
                {r.product ? <span className="block font-extrabold break-words">{r.title}</span> : <input aria-label="Ред" maxLength={200} value={r.title} onChange={(e) => onRows((old) => old.map((o) => (o.id === r.id ? { ...o, title: e.target.value } : o)))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())} className={plain} />}
                {r.product && <span className="note block break-words">{aboutProduct(r.product)}</span>}
              </span>
              <button type="button" aria-label={`Махни ${r.title}`} onClick={() => onRows((old) => old.filter((o) => o.id !== r.id))} className="press grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} weight={2.8} /></button>
            </li>
          ))}
        </ul>
        <div className="flex min-h-[50px] items-center gap-2">
          {list && <span aria-hidden className="-ml-1 grid w-[30px] shrink-0 place-items-center text-edge"><Icon name="plus" size={18} weight={3} /></span>}
          <input
            ref={input}
            aria-label={list ? 'Нов ред' : 'Задача'}
            autoFocus={isNew}
            enterKeyHint={list || isNew ? 'next' : 'done'}
            autoComplete="off"
            maxLength={200}
            value={line}
            onChange={(e) => onLine(e.target.value)}
            onKeyDown={(e) => {
              // Enter is for the next row, not for saving. A saved task that is only renamed is saved.
              if (e.key !== 'Enter' || (!list && !isNew)) return
              e.preventDefault()
              onNext()
            }}
            placeholder={list ? 'Следващ ред' : 'Напиши го тук'}
            className={plain}
          />
          {onSpeak && <button type="button" aria-label="Кажи го с глас" onClick={onSpeak} className="press grid size-[46px] shrink-0 place-items-center rounded-[16px] bg-ground text-pine"><Icon name="mic" size={23} /></button>}
        </div>
      </div>
      {hint && <Hint product={hint} onTake={() => { onRows((old) => [...old, rowOf(hint)]); onLine(''); input.current?.focus() }} />}
      <div className="grid grid-cols-2 gap-2.5">
        {/* The field keeps the focus, so that the keyboard stays. */}
        <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => { onNext(); input.current?.focus() }} className="soft-btn flex h-12 items-center justify-center gap-2"><Icon name="plus" size={19} weight={3} />Още ред</button>
        <button type="button" onClick={onPick} className="soft-btn flex h-12 items-center justify-center gap-2"><Icon name="basket" size={21} weight={2.4} />От Пазар</button>
      </div>
    </>
  )
}
