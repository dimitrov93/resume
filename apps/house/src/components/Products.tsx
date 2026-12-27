'use client'

import { useEffect, useState } from 'react'
import { CHAINS, GROUPS, OFFERS, PRODUCT_FIELDS, aisleOf, basicKey, basicsOf, groupOf, hasUsualPrice, latin, onlyIn, priceNow, rank, searchWords, unitOf, type Chain, type Product } from '@/lib/catalog'
import { shortDate } from '@/lib/dates'
import { guessAisle } from '@/lib/guess'
import { supabase } from '@/lib/supabase'
import { showMoney, showPrice, usualPrice, type Unit } from '@/lib/units'
import { useCounts, type Target } from '@/lib/useCounts'
import { useProductSettings } from '@/lib/useProductSettings'
import { Icon } from './Icon'
import { Stepper } from './Stepper'
import { Segmented } from './ui'
import { ProductSheet } from './UnitPrice'

const PAGE = 60
type Result = { for: string; items: Product[]; failed: boolean }

/** Products of one group, or of all groups when there are words to search for. */
function useProducts(groupId: string, chain: Chain | 'all', search: string): Result | null {
  const id = [search ? '' : groupId, chain, search].join('|')
  const [result, setResult] = useState<Result | null>(null)
  useEffect(() => {
    let stale = false
    const timer = setTimeout(async () => {
      let query = supabase.from('products').select(PRODUCT_FIELDS)
      // The key is in Latin letters, so "милка" also finds "Milka".
      if (search) for (const w of search.split(' ')) query = query.or(`title.ilike.%${w}%,key.ilike.%${latin(w)}%`)
      else if (groupId === OFFERS) query = query.not('offer', 'is', null)
      else query = query.in('category', GROUPS.find((g) => g.id === groupId)!.categories)
      if (chain !== 'all') query = groupId === OFFERS && !search ? query.eq('offer_chain', chain) : query.contains('chains', [chain])
      const { data, error } = await (groupId === OFFERS && !search ? query.order('category') : query).order('title').limit(1000)
      if (stale) return
      const items = (data ?? []) as Product[]
      setResult({ for: id, items: search ? rank(items, search.split(' ')) : items, failed: !!error })
    }, search ? 250 : 0)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [id, groupId, chain, search])
  return result?.for === id ? result : null
}

export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Icon name="search" size={22} weight={2.6} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" />
      <input type="text" enterKeyHint="search" autoComplete="off" autoCorrect="off" aria-label="Търси продукт" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} placeholder="Търси продукт" className="field pr-13! pl-12!" />
      {value && (
        <button aria-label="Изчисти търсенето" onClick={() => onChange('')} className="press absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center text-soft"><Icon name="close" size={20} weight={3} /></button>
      )}
    </div>
  )
}

/** Stays at the top while the page scrolls. */
export const SearchBar = ({ children }: { children: React.ReactNode }) => (
  <div className="sticky top-0 z-20 -mx-[18px] flex items-center gap-3 bg-ground px-[18px] pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5">{children}</div>
)

export function Products({ target, q }: { target: Target; q: string }) {
  const [groupId, setGroupId] = useState(GROUPS[0].id)
  const [chain, setChain] = useState<Chain | 'all'>('all')
  const [more, setMore] = useState({ for: '', pages: 1 })
  const { rowOf, setAmount, setUnit } = useCounts(target)
  const { settle } = useProductSettings()
  const [editing, setEditing] = useState<{ product: Product; unit: Unit; price: number | null } | null>(null)
  const words = searchWords(q)
  const search = words.join(' ')
  const result = useProducts(groupId, chain, search)

  const view = [groupId, chain, search].join('|')
  const shown = PAGE * (more.for === view ? more.pages : 1)
  const basics = search ? rank(GROUPS.flatMap(basicsOf).filter((p) => words.every((w) => p.title.toLowerCase().includes(w))), words) : GROUPS.filter((g) => g.id === groupId).flatMap(basicsOf)
  const typed = q.trim().replace(/\s+/g, ' ').slice(0, 120)
  const own: Product = { key: basicKey(typed), title: typed.charAt(0).toUpperCase() + typed.slice(1), chains: [], price: null, category: 0 }
  const showOwn = search && !basics.some((p) => p.key === own.key)
  const date = result?.items.map((p) => p.seen_on ?? '').sort().at(-1)

  const row = (p: Product, isOwn = false) => {
    const only = onlyIn(p.chains)
    const categories = groupOf(p)?.categories ?? []
    const storePrice = priceNow(p) ?? (isOwn || !result || !hasUsualPrice(p) ? null : usualPrice(p.title, unitOf(p), result.items.filter((x) => categories.includes(x.category))))
    const { unit, price, isOwn: isSet } = settle(p.key, unitOf(p), storePrice)
    const about = isSet && price !== storePrice ? 'твоя цена ' : p.category === 0 ? 'около ' : p.chains.length > 1 ? 'от ' : ''
    const chosen = rowOf(p.key)
    const promo = !!p.offer && price === p.offer
    const card = p.card_price && p.card_price < (p.offer ?? p.price ?? Infinity) ? `${showMoney(p.card_price)} с ${p.card_chain === 'lidl' ? 'Lidl Plus' : 'Kaufland Card'}` : ''
    return (
      <li key={p.key} className={`flex min-h-[60px] items-center gap-3 py-1.5 ${chosen ? '-mx-1.5 my-0.5 -ml-2.5 rounded-[18px] bg-leaf-tint pr-1.5 pl-2.5' : ''}`}>
        <button aria-label={`Мярка и цена: ${p.title}`} onClick={() => setEditing({ product: p, unit: unitOf(p), price: storePrice })} className="press min-h-11 min-w-0 flex-1 text-left">
          <span className="block font-extrabold break-words">{p.title}{only && <span className="text-coral-ink"> – {only}</span>}</span>
          <span className="flex items-center gap-1.5 text-[15px] leading-5 text-soft"><span className="min-w-0">
              {promo ? <><b className="text-leaf-ink">{showPrice(price!, unit)}</b> <s aria-label={`преди ${showMoney(p.price!)}`}>{showMoney(p.price!)}</s>{p.chains.length > 1 && ` в ${CHAINS[p.offer_chain!]}`}{p.offer_until && ` до ${shortDate(p.offer_until)}`}</> : price !== null && !(card && price === p.card_price) ? about + showPrice(price, unit) : isOwn ? 'Както го написа' : !card && 'без цена'}
              {card && <span className="font-bold text-honey-ink">{(promo || (price !== null && price !== p.card_price)) && ', '}{card}</span>}
            </span><Icon name="pencil" size={15} weight={2.6} className="shrink-0" /></span>
        </button>
        <Stepper name={p.title} amount={chosen?.amount ?? 0} unit={chosen?.unit ?? unit} onChange={(n) => setAmount(p, n, isOwn ? guessAisle(p.title) : aisleOf(p), unit, price)} onUnit={(u) => setUnit(p, u)} />
      </li>
    )
  }

  const plain = (basics.length > 0 || showOwn) && (
    <section>
      <h2 className="mx-1 mt-5">Обикновени</h2>
      <p className="mx-1 mb-2 text-[15px] leading-5 text-soft">Без марка, за всеки магазин</p>
      <ul className="rounded-[24px] bg-white py-1.5 pr-2.5 pl-4">
        {basics.map((p) => row(p))}
        {showOwn && row(own, true)}
      </ul>
    </section>
  )
  const priced = (
    <section>
      <h2 className="mx-1 mt-5 mb-2">От магазините{result && result.items.length > 0 && <span className="text-soft"> {result.items.length}{result.items.length === 1000 && '+'}</span>}</h2>
      {!result ? (
        <div role="status" aria-label="Зарежда се" className="h-40 rounded-[24px] bg-white/70" />
      ) : result.items.length ? (
        <ul className="rounded-[24px] bg-white py-1.5 pr-2.5 pl-4">{result.items.slice(0, shown).map((p) => row(p))}</ul>
      ) : (
        <p className="mx-1 text-soft">{result.failed ? 'Продуктите не се заредиха. Провери връзката.' : basics.length ? 'Магазините не дават цени за това. Добави го от „Обикновени“.' : 'Няма го в данните на магазините. Добави го, както си го написал.'}</p>
      )}
      {result && result.items.length > shown && (
        <button onClick={() => setMore({ for: view, pages: shown / PAGE + 1 })} className="press mt-3 h-12 w-full rounded-2xl bg-mist font-extrabold text-pine">Покажи още</button>
      )}
    </section>
  )

  return (
    <>
      <div className="mt-3">
        <Segmented
          label="Магазин"
          options={[{ value: 'all' as Chain | 'all', label: 'Всички' }, ...(Object.keys(CHAINS) as Chain[]).map((value) => ({ value, label: CHAINS[value] }))]}
          value={chain}
          onPick={setChain}
        />
      </div>
      {!search && (
        <div role="group" aria-label="Група" className="-mx-[18px] mt-3 flex gap-2 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
          {[{ id: OFFERS, name: 'Промоции' }, ...GROUPS].map((g) => (
            <button key={g.id} aria-pressed={g.id === groupId} onClick={(e) => { setGroupId(g.id); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }) }} className="press h-11 shrink-0 rounded-2xl bg-white px-4 text-[16px] font-extrabold whitespace-nowrap aria-pressed:bg-pine aria-pressed:text-white">
              {g.name}
            </button>
          ))}
        </div>
      )}
      {/* With a store picked, its own products go first. */}
      {chain === 'all' || search ? <>{plain}{priced}</> : <>{priced}{plain}</>}
      <p className="mx-1 mt-5 pb-16 text-[14px] leading-5 text-soft">
        Продукти и цени: Комисия за защита на потребителите, „Колко струва“, и офертите на kaufland.bg и lidl.bg{date && `, към ${shortDate(date)}`}. Цената може да е различна в твоя магазин.
      </p>
      {editing && <ProductSheet {...editing} onClose={() => setEditing(null)} />}
    </>
  )
}

/** The yellow button above the tabs. */
export const ToList = ({ count, total, label = 'Към списъка', onClick }: { count: number; label?: string; total: number; onClick: () => void }) => (
  <div className="at-bottom pointer-events-none fixed inset-x-0 z-20 mx-auto max-w-[520px] px-[18px]" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 90px)' }}>
    <button onClick={onClick} className="press pointer-events-auto flex h-14 w-full items-center justify-center rounded-[20px] bg-sun text-[17px] font-black shadow-[0_6px_16px_rgb(18_48_43/0.24)]">{label} ({count}){total > 0 && ` – около ${showMoney(total)}`}</button>
  </div>
)
