import { CHAINS, onlyIn, type Chain } from '@/lib/catalog'
import { isAbout, sourceOf, sourceSummary } from '@/lib/source'
import { keysOf } from '@/lib/text'
import { AISLES, type Item } from '@/lib/types'
import { aboutTotal, costOf, showMoney, type Unit } from '@/lib/units'
import { Icon } from '@/components/Icon'
import { Stepper } from '@/components/shopping/Stepper'

export const StoreName = ({ chains, faded = false }: { chains: string[]; faded?: boolean }) => {
  const only = onlyIn(chains)
  return only && <span className={faded ? '' : 'text-coral-ink'}> – {only}</span>
}

export function ByAisle<T extends Item>({ items, children }: { items: T[]; children: (item: T) => React.ReactNode }) {
  return keysOf(AISLES).map((aisle) => {
    const group = items.filter((s) => s.aisle === aisle)
    return group.length > 0 && (
      <div key={aisle}>
        <h3 className="note px-4 pt-3 font-extrabold">{AISLES[aisle]}</h3>
        <ul>{group.map(children)}</ul>
      </div>
    )
  })
}

type RowActions<T> = { onOpen: (item: T) => void; onAmount: (item: T, amount: number) => void; onUnit: (item: T, unit: Unit) => void }

/** The dark block with the chosen products, what they cost together and the next step. */
export function Chosen<T extends Item>({ title, items, action, onAction, ...actions }: { title: string; items: T[]; action: string; onAction: () => void } & RowActions<T>) {
  const unknown = items.filter((s) => s.price === null).length
  return (
    <section aria-label={title} className="card mt-3 overflow-hidden border-[3px] border-pine">
      <div className="bg-pine px-4 pt-2 pb-3 text-white">
        <h2 className="flex items-baseline justify-between gap-3"><span>{title} <span className="opacity-75">{items.length}</span></span><span className="text-[24px] leading-8 font-black tabular-nums">{aboutTotal(items) || 'без сбор'}</span></h2>
        <p className="text-[15px] leading-5 opacity-85">{sourceSummary(items)}.{unknown > 0 && ' Докосни името, за да добавиш цена.'}</p>
      </div>
      <ByAisle items={items}>{(item) => <ChosenRow key={item.id} item={item} {...actions} />}</ByAisle>
      <div className="p-2.5 pt-2">
        <button onClick={onAction} className="press flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-sun text-[17px] font-black"><Icon name="basket" size={22} />{action}</button>
      </div>
    </section>
  )
}

function ChosenRow<T extends Item>({ item, onOpen, onAmount, onUnit }: { item: T } & RowActions<T>) {
  const taken = 'in_cart' in item && !!item.in_cart
  const cost = costOf(item)
  const from = cost === null ? '' : sourceOf(item.price_from)
  const store = 'store' in item ? (item.store as Chain | null) : null
  return (
    <li className="flex min-h-[60px] items-center gap-2 pr-2.5 pl-4">
      <button onClick={() => onOpen(item)} className="press min-h-14 min-w-0 flex-1 py-1.5 text-left">
        <span className={`block font-extrabold break-words ${taken ? 'text-soft line-through decoration-2' : ''}`}>{item.name}{!from && <StoreName chains={item.chains} faded={taken} />}</span>
        <span className="note flex items-center gap-1.5"><span className="min-w-0 break-words">{[item.qty, cost === null ? 'без цена' : (isAbout(item.price_from) ? 'около ' : '') + showMoney(cost)].filter(Boolean).join(', ')}{from && <span className={store && from.startsWith('от') && from !== `от ${CHAINS[store]}` ? 'text-coral-ink' : ''}> {from}</span>}</span><Icon name="pencil" size={15} weight={2.6} className="shrink-0" /></span>
      </button>
      {taken ? <span className="px-2 text-[15px] font-extrabold text-leaf-ink">Взето</span> : <Stepper name={item.name} amount={item.amount} unit={item.unit} onChange={(amount) => onAmount(item, amount)} onUnit={(unit) => onUnit(item, unit)} />}
    </li>
  )
}
