import { CHAINS, onlyIn, type Chain } from '@/lib/catalog'
import { isAbout, sourceOf, sourceSummary } from '@/lib/source'
import { AISLES, type Aisle, type Item } from '@/lib/types'
import { aboutTotal, costOf, showMoney, type Unit } from '@/lib/units'
import { Icon } from './Icon'
import { Stepper } from './Stepper'

export const StoreName = ({ chains, faded = false }: { chains: string[]; faded?: boolean }) => {
  const only = onlyIn(chains)
  return only && <span className={faded ? '' : 'text-coral-ink'}> – {only}</span>
}

export function ByAisle<T extends Item>({ items, children }: { items: T[]; children: (item: T) => React.ReactNode }) {
  return (Object.keys(AISLES) as Aisle[]).map((aisle) => {
    const group = items.filter((s) => s.aisle === aisle)
    return group.length > 0 && (
      <div key={aisle}>
        <h3 className="px-4 pt-3 text-[15px] leading-5 font-extrabold text-soft">{AISLES[aisle]}</h3>
        <ul>{group.map(children)}</ul>
      </div>
    )
  })
}

/** The dark block with the chosen products and what they cost together. */
export function Chosen({ title, items, children }: { title: string; items: Item[]; children: React.ReactNode }) {
  const unknown = items.filter((s) => s.price === null).length
  return (
    <section aria-label={title} className="mt-3 overflow-hidden rounded-[24px] border-[3px] border-pine bg-white">
      <div className="bg-pine px-4 pt-2 pb-3 text-white">
        <h2 className="flex items-baseline justify-between gap-3"><span>{title} <span className="opacity-75">{items.length}</span></span><span className="text-[24px] leading-8 font-black tabular-nums">{aboutTotal(items) || 'без сбор'}</span></h2>
        <p className="text-[15px] leading-5 opacity-85">{sourceSummary(items)}.{unknown > 0 && ' Докосни името, за да добавиш цена.'}</p>
      </div>
      {children}
    </section>
  )
}

export function ChosenRow({ item, taken = false, onOpen, onAmount, onUnit }: { item: Item; taken?: boolean; onOpen: () => void; onAmount: (amount: number) => void; onUnit: (unit: Unit) => void }) {
  const cost = costOf(item)
  const from = cost === null ? '' : sourceOf(item.price_from)
  const store = 'store' in item ? (item.store as Chain | null) : null
  return (
    <li className="flex min-h-[60px] items-center gap-2 pr-2.5 pl-4">
      <button onClick={onOpen} className="press min-h-14 min-w-0 flex-1 py-1.5 text-left">
        <span className={`block font-extrabold break-words ${taken ? 'text-soft line-through decoration-2' : ''}`}>{item.name}{!from && <StoreName chains={item.chains} faded={taken} />}</span>
        <span className="flex items-center gap-1.5 text-[15px] leading-5 text-soft"><span className="min-w-0 break-words">{[item.qty, cost === null ? 'без цена' : (isAbout(item.price_from) ? 'около ' : '') + showMoney(cost)].filter(Boolean).join(', ')}{from && <span className={store && from.startsWith('от') && from !== `от ${CHAINS[store]}` ? 'text-coral-ink' : ''}> {from}</span>}</span><Icon name="pencil" size={15} weight={2.6} className="shrink-0" /></span>
      </button>
      {taken ? <span className="px-2 text-[15px] font-extrabold text-leaf-ink">Взето</span> : <Stepper name={item.name} amount={item.amount} unit={item.unit} onChange={onAmount} onUnit={onUnit} />}
    </li>
  )
}
