'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Edge } from '@/components/shopping/Edge'
import { Stepper } from '@/components/shopping/Stepper'
import { ProductSheet } from '@/components/shopping/UnitPrice'
import { Loading } from '@/components/ui'
import { RECEIPTS, boughtIn, type Bought } from '@/lib/bought'
import { CHAINS, GROUPS, OFFERS, PHARMACY, aisleOf, basicProduct, basicsOf, onlyIn, onlyStoreFor, rank, searchWords, unitOf, type Product } from '@/lib/catalog'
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

/** How many products are drawn at first and every time the end comes near. */
const PAGE = 60
type Props = { target: Target; groupId: string; q: string; /** What is on the receipts, for its own shelf and for the search. */ bought?: Bought[]; /** Only what the stores sell, under the name of the group, for a page with more groups. */ brief?: boolean; onEnd?: () => void }
/** The products of one group, or of all while searching. With a store picked, only what that store has. */
export function Products({ target, groupId, q, bought = [], brief = false, onEnd }: Props) {
  const chain = target.store
  const [more, setMore] = useState({ for: '', pages: 1 })
  const { rowOf, setAmount, setUnit } = useCounts(target)
  const { settle } = useProductSettings()
  const [editing, setEditing] = useState<{ product: Product; unit: Unit; found: Found | null } | null>(null)
  const words = searchWords(q)
  const search = words.join(' ')
  const single = search || groupId === RECEIPTS ? null : onlyStoreFor(groupId)
  const result = useProducts(groupId, chain, search)

  const view = [groupId, chain, search].join('|')
  const shown = PAGE * (more.for === view ? more.pages : 1)
  const basics = search ? rank(GROUPS.flatMap(basicsOf).filter((p) => words.every((w) => p.title.toLowerCase().includes(w))), words) : GROUPS.filter((g) => g.id === groupId).flatMap(basicsOf)
  const typed = q.trim().replace(/\s+/g, ' ').slice(0, 120)
  const own = basicProduct(cap(typed))
  const showOwn = search && !basics.some((p) => p.key === own.key)
  const date = result?.items.map((p) => p.seen_on ?? '').sort().at(-1)

  const row = (p: Product, isOwn = false, paid?: Bought) => {
    const usual = paid?.unit ?? unitOf(p)
    const only = single || chain ? '' : onlyIn(p.chains)
    const found = paid ? { price: paid.price, price_from: paid.price_from } : shelfPrice(p, chain, isOwn || !result ? null : result.items)
    const storePrice = found?.price ?? null
    const { unit, price, isOwn: isSet } = settle(p.key, usual, storePrice)
    const from = price === null ? null : isSet && price !== storePrice ? OWN : (found?.price_from ?? null)
    const chosen = rowOf(p.key)
    const promo = !!p.offer && price === p.offer
    const card = p.card_price && p.card_price < (p.offer ?? p.price ?? Infinity) ? `${showMoney(p.card_price)} с ${p.card_chain === 'lidl' ? 'Lidl Plus' : 'Kaufland Card'}` : ''
    return (
      <li key={p.key} className={`flex min-h-[60px] items-center gap-3 py-1.5 ${chosen ? '-mx-1.5 my-0.5 -ml-2.5 rounded-[18px] bg-leaf-tint pr-1.5 pl-2.5' : ''}`}>
        <button aria-label={`Мярка и цена: ${p.title}`} onClick={() => setEditing({ product: p, unit: usual, found })} className="press min-h-11 min-w-0 flex-1 text-left">
          <span className="block font-extrabold break-words">{p.title}{only && <span className="text-coral-ink"> – {only}</span>}</span>
          <span className="note flex items-center gap-1.5"><span className="min-w-0">
              {paid && price === paid.price ? `${showPrice(price, unit)} на ${shortDate(paid.day)}${chain ? '' : ` в ${paid.shop}`}` : promo ? <><b className="text-leaf-ink">{showPrice(price!, unit)}</b> <s aria-label={`преди ${showMoney(p.price!)}`}>{showMoney(p.price!)}</s>{p.chains.length > 1 && ` в ${CHAINS[p.offer_chain!]}`}{p.offer_until && ` до ${shortDate(p.offer_until)}`}</> : price !== null && !(card && price === p.card_price) ? `${isAbout(from) || (p.chains[0] === PHARMACY && from !== OWN) ? 'около ' : ''}${showPrice(price, unit)}${p.category === 0 || from === OWN || (!only && !chain && !single) ? ` ${sourceOf(from)}` : ''}` : isOwn ? 'Както го написа' : !card && (chain ? `без цена в ${CHAINS[chain]}` : 'без цена')}
              {card && <span className="font-bold text-honey-ink">{(promo || (price !== null && price !== p.card_price)) && ', '}{card}</span>}
            </span><Icon name="pencil" size={15} weight={2.6} className="shrink-0" /></span>
        </button>
        <Stepper name={p.title} amount={chosen?.amount ?? 0} unit={chosen?.unit ?? unit} onChange={(n) => setAmount(p, n, paid?.aisle ?? (isOwn ? guessAisle(p.title) : aisleOf(p)), unit, price === null || !from ? null : { price, price_from: from })} onUnit={(u) => setUnit(p, u)} />
      </li>
    )
  }

  const mine = search || groupId === RECEIPTS ? boughtIn(bought, chain, words) : []
  const paid = mine.length > 0 && (
    <section>
      <h2 className="mx-1 mt-5">От твоите бележки <span className="text-soft">{mine.length}</span></h2>
      <p className="note mx-1 mb-2">С цената, която плати последно</p>
      <ul className="card py-1.5 pr-2.5 pl-4">{mine.map((b) => row(b.product, false, b))}</ul>
    </section>
  )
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
      <h2 className="mx-1 mt-5 mb-2">{brief ? GROUPS.find((g) => g.id === groupId)!.name : chain ? `${groupId === OFFERS && !search ? 'Промоции от' : 'От'} ${CHAINS[chain]}` : single ? `От ${single === PHARMACY ? 'аптеките' : CHAINS[single]}` : 'От магазините'}{result && result.items.length > 0 && <span className="text-soft"> {result.items.length}{result.items.length === MAX_ROWS && '+'}</span>}</h2>
      {!result ? (
        <Loading className="h-40 rounded-[24px] bg-white/70" />
      ) : result.items.length ? (
        <ul className="card py-1.5 pr-2.5 pl-4">{result.items.slice(0, shown).map((p) => row(p))}</ul>
      ) : (
        <p className="mx-1 text-soft">{result.failed ? 'Продуктите не се заредиха. Провери връзката.' : groupId === OFFERS && !search ? 'Днес няма промоции.' : basics.length ? 'Магазините не дават цени за това. Добави го от „Обикновени“.' : 'Няма го в данните на магазините. Добави го, както си го написал.'}</p>
      )}
      {/* A new line every time, because the old one tells only once that it is near. */}
      {result && result.items.length > shown ? <Edge key={shown} onNear={() => setMore({ for: view, pages: shown / PAGE + 1 })} /> : result && !result.failed && onEnd && <Edge onNear={onEnd} />}
    </section>
  )

  return (
    <>
      {paid}
      {/* With a store picked, its own products go first. */}
      {groupId === RECEIPTS && !search ? null : brief ? priced : !chain || search ? <>{plain}{priced}</> : <>{priced}{plain}</>}
      {!brief && (groupId !== RECEIPTS || search) && <p className="mx-1 mt-5 text-[14px] leading-5 text-soft">
        Продукти и цени: Комисия за защита на потребителите, „Колко струва“, офертите на kaufland.bg и lidl.bg и магазинът lito.bg{date && `, към ${shortDate(date)}`}. {single === PHARMACY ? 'Цената е средната от няколко вериги аптеки, в твоята може да е друга.' : 'Цената може да е различна в твоя магазин.'}
      </p>}
      {editing && <ProductSheet {...editing} chain={chain} onClose={() => setEditing(null)} />}
    </>
  )
}
