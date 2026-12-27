import { CHAINS, type Chain } from './catalog.ts'
import { sourceOf } from './source.ts'
import { showMoney, showPrice, type Unit } from './units.ts'

/** One product with a new price, and in how many places it is. `old` is null when it had none. */
export type PriceChange = { name: string; unit: Unit; old: number | null; new: number; from: string; lists: number; recipes: number }
type Load = { chain: Chain; products?: number; offers?: number; error?: string }
export type PriceUpdate = { id: string; created_at: string; checked: number; changes: PriceChange[]; loads: Load[] }

/** The same product in 3 recipes is one change. */
export function addChange(changes: PriceChange[], c: Omit<PriceChange, 'lists' | 'recipes'>, inRecipe: boolean) {
  let same = changes.find((x) => x.name === c.name && x.unit === c.unit && x.old === c.old && x.new === c.new)
  if (!same) changes.push((same = { ...c, lists: 0, recipes: 0 }))
  if (inRecipe) same.recipes++
  else same.lists++
}

/** The biggest differences first. */
export const bySize = (changes: PriceChange[]) => {
  const size = (c: PriceChange) => (c.old ? Math.abs(c.new - c.old) / c.old : 0)
  return [...changes].sort((a, b) => size(b) - size(a))
}

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`
export const changeLine = (c: PriceChange) => `${c.old === null ? '' : `${showMoney(c.old)} → `}${showPrice(c.new, c.unit)}`
export const placeLine = (c: PriceChange) => [sourceOf(c.from) || 'ориентировъчна', [c.lists && many(c.lists, 'списък', 'списъка'), c.recipes && many(c.recipes, 'рецепта', 'рецепти')].filter(Boolean).join(' и ')].filter(Boolean).join(', в ')

/** Which stores sent their prices and which did not. Empty when the prices were not loaded with this update. */
export function loadLine(loads: Load[]) {
  if (!loads.length) return ''
  const chains = Object.keys(CHAINS) as Chain[]
  const good = chains.filter((c) => loads.some((l) => l.chain === c && l.products))
  const bad = chains.filter((c) => !good.includes(c))
  // The last answer of each store, in case it was asked twice.
  const offers = chains.reduce((n, c) => n + (loads.findLast((l) => l.chain === c && l.offers)?.offers ?? 0), 0)
  const names = (list: Chain[]) => list.map((c) => CHAINS[c]).join(', ')
  return [good.length && `Обновени: ${names(good)}${offers ? ` и ${offers} промоции` : ''}.`, bad.length && `Без нови данни: ${names(bad)}.`].filter(Boolean).join(' ')
}

/** The notification: how many prices changed, then as many of them as fit. */
export function pushText({ checked, changes, loads }: Pick<PriceUpdate, 'checked' | 'changes' | 'loads'>) {
  const failed = loadLine(loads).match(/Без нови данни.*/)?.[0] ?? ''
  if (!changes.length) return { title: 'Няма промяна в цените', body: [`Проверено: ${many(checked, 'продукт', 'продукта')} в списъците и рецептите.`, failed].filter(Boolean).join(' ') }
  const first = bySize(changes).slice(0, 4).map((c) => `${c.name} ${changeLine(c)}`)
  const rest = changes.length - first.length
  return { title: many(changes.length, 'променена цена', 'променени цени'), body: [...first, rest > 0 && `и още ${rest}`, failed].filter(Boolean).join('\n') }
}
