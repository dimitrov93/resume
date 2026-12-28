'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Stepper } from '@/components/shopping/Stepper'
import { ProductSheet } from '@/components/shopping/UnitPrice'
import { Loading, Pill, PillRow, Segmented } from '@/components/ui'
import { CHAINS, GROUPS, OFFERS, STORES, aisleOf, basicProduct, basicsOf, onlyIn, rank, searchWords, unitOf, type Chain, type Product } from '@/lib/catalog'
import { shortDate } from '@/lib/dates'
import { guessAisle } from '@/lib/guess'
import { shelfPrice } from '@/lib/shelfPrice'
import { OWN, isAbout, sourceOf } from '@/lib/source'
import type { Found } from '@/lib/storePrice'
import { cap } from '@/lib/text'
import { showMoney, showPrice, type Unit } from '@/lib/units'
import { useCounts, type Target } from '@/lib/useCounts'
import { MAX_ROWS, useProducts } from '@/lib/useProducts'
import { useProductSettings } from '@/lib/useProductSettings'

/** How many products are drawn at first and with every "Покажи още". */
const PAGE = 60
/** `onStore`: the page that has the products chooses the store itself, so here it is only repeated while searching. */
export function Products({ target, q, onStore }: { target: Target; q: string; onStore?: (store: Chain | null) => void }) {
  const [groupId, setGroupId] = useState(GROUPS[0].id)
  const [picked, setPicked] = useState<Chain | null>(null)
  const chain = 'store' in target ? target.store : picked
  const [more, setMore] = useState({ for: '', pages: 1 })
  const { rowOf, setAmount, setUnit } = useCounts(target)
  const { settle } = useProductSettings()
  const [editing, setEditing] = useState<{ product: Product; unit: Unit; found: Found | null } | null>(null)
  const words = searchWords(q)
  const search = words.join(' ')
  const result = useProducts(groupId, chain, search)

  const view = [groupId, chain, search].join('|')
  const shown = PAGE * (more.for === view ? more.pages : 1)
  const basics = search ? rank(GROUPS.flatMap(basicsOf).filter((p) => words.every((w) => p.title.toLowerCase().includes(w))), words) : GROUPS.filter((g) => g.id === groupId).flatMap(basicsOf)
  const typed = q.trim().replace(/\s+/g, ' ').slice(0, 120)
  const own = basicProduct(cap(typed))
  const showOwn = search && !basics.some((p) => p.key === own.key)
  const date = result?.items.map((p) => p.seen_on ?? '').sort().at(-1)

  const row = (p: Product, isOwn = false) => {
    const only = onlyIn(p.chains)
    const found = shelfPrice(p, chain, isOwn || !result ? null : result.items)
    const storePrice = found?.price ?? null
    const { unit, price, isOwn: isSet } = settle(p.key, unitOf(p), storePrice)
    const from = price === null ? null : isSet && price !== storePrice ? OWN : (found?.price_from ?? null)
    const chosen = rowOf(p.key)
    const promo = !!p.offer && price === p.offer
    const card = p.card_price && p.card_price < (p.offer ?? p.price ?? Infinity) ? `${showMoney(p.card_price)} с ${p.card_chain === 'lidl' ? 'Lidl Plus' : 'Kaufland Card'}` : ''
    return (
      <li key={p.key} className={`flex min-h-[60px] items-center gap-3 py-1.5 ${chosen ? '-mx-1.5 my-0.5 -ml-2.5 rounded-[18px] bg-leaf-tint pr-1.5 pl-2.5' : ''}`}>
        <button aria-label={`Мярка и цена: ${p.title}`} onClick={() => setEditing({ product: p, unit: unitOf(p), found })} className="press min-h-11 min-w-0 flex-1 text-left">
          <span className="block font-extrabold break-words">{p.title}{only && <span className="text-coral-ink"> – {only}</span>}</span>
          <span className="note flex items-center gap-1.5"><span className="min-w-0">
              {promo ? <><b className="text-leaf-ink">{showPrice(price!, unit)}</b> <s aria-label={`преди ${showMoney(p.price!)}`}>{showMoney(p.price!)}</s>{p.chains.length > 1 && ` в ${CHAINS[p.offer_chain!]}`}{p.offer_until && ` до ${shortDate(p.offer_until)}`}</> : price !== null && !(card && price === p.card_price) ? `${isAbout(from) ? 'около ' : ''}${showPrice(price, unit)}${p.category === 0 || from === OWN || (!only && !chain) ? ` ${sourceOf(from)}` : ''}` : isOwn ? 'Както го написа' : !card && (chain ? `без цена в ${CHAINS[chain]}` : 'без цена')}
              {card && <span className="font-bold text-honey-ink">{(promo || (price !== null && price !== p.card_price)) && ', '}{card}</span>}
            </span><Icon name="pencil" size={15} weight={2.6} className="shrink-0" /></span>
        </button>
        <Stepper name={p.title} amount={chosen?.amount ?? 0} unit={chosen?.unit ?? unit} onChange={(n) => setAmount(p, n, isOwn ? guessAisle(p.title) : aisleOf(p), unit, price === null || !from ? null : { price, price_from: from })} onUnit={(u) => setUnit(p, u)} />
      </li>
    )
  }

  const plain = (basics.length > 0 || showOwn) && (
    <section>
      <h2 className="mx-1 mt-5">Обикновени</h2>
      <p className="note mx-1 mb-2">Без марка. Цената е на обикновен такъв продукт</p>
      <ul className="card py-1.5 pr-2.5 pl-4">
        {basics.map((p) => row(p))}
        {showOwn && row(own, true)}
      </ul>
    </section>
  )
  const priced = (
    <section>
      <h2 className="mx-1 mt-5 mb-2">От магазините{result && result.items.length > 0 && <span className="text-soft"> {result.items.length}{result.items.length === MAX_ROWS && '+'}</span>}</h2>
      {!result ? (
        <Loading className="h-40 rounded-[24px] bg-white/70" />
      ) : result.items.length ? (
        <ul className="card py-1.5 pr-2.5 pl-4">{result.items.slice(0, shown).map((p) => row(p))}</ul>
      ) : (
        <p className="mx-1 text-soft">{result.failed ? 'Продуктите не се заредиха. Провери връзката.' : basics.length ? 'Магазините не дават цени за това. Добави го от „Обикновени“.' : 'Няма го в данните на магазините. Добави го, както си го написал.'}</p>
      )}
      {result && result.items.length > shown && (
        <button onClick={() => setMore({ for: view, pages: shown / PAGE + 1 })} className="soft-btn mt-3 h-12 w-full">Покажи още</button>
      )}
    </section>
  )

  return (
    <>
      {(!onStore || search) && <div className="mt-3"><Segmented label="Магазин" options={STORES} value={chain} onPick={onStore ?? setPicked} /></div>}
      {!search && (
        <PillRow label="Група">
          {[{ id: OFFERS, name: 'Промоции' }, ...GROUPS].map((g) => <Pill key={g.id} on={g.id === groupId} onPick={() => setGroupId(g.id)}>{g.name}</Pill>)}
        </PillRow>
      )}
      {/* With a store picked, its own products go first. */}
      {!chain || search ? <>{plain}{priced}</> : <>{priced}{plain}</>}
      <p className="mx-1 mt-5 pb-16 text-[14px] leading-5 text-soft">
        Продукти и цени: Комисия за защита на потребителите, „Колко струва“, и офертите на kaufland.bg и lidl.bg{date && `, към ${shortDate(date)}`}. Цената може да е различна в твоя магазин.
      </p>
      {editing && <ProductSheet {...editing} onClose={() => setEditing(null)} />}
    </>
  )
}

/** The yellow button above the tabs. */
export const ToList = ({ count, total, label = 'Към списъка', onClick }: { count: number; label?: string; total: string; onClick: () => void }) => (
  <div className="at-bottom pointer-events-none fixed inset-x-0 z-20 mx-auto max-w-[520px] px-[18px]" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 90px)' }}>
    <button onClick={onClick} className="press pointer-events-auto flex h-14 w-full items-center justify-center rounded-[20px] bg-sun text-[17px] font-black shadow-[0_6px_16px_rgb(18_48_43/0.24)]">{label} ({count}){total && ` – ${total}`}</button>
  </div>
)
