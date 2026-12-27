import { CYR } from '../../supabase/functions/sync-products/names.ts'
import type { Aisle } from './types'

export type Chain = 'kaufland' | 'lidl' | 'billa'
export const CHAINS: Record<Chain, string> = { kaufland: 'Kaufland', lidl: 'Lidl', billa: 'Billa' }
export type Product = { key: string; title: string; chains: Chain[]; price: number | null; category: number; seen_on?: string }

/** `categories` are the numbers in the official price data; `basics` are plain everyday names sold in all 3 stores. */
export type Group = { id: string; name: string; aisle: Aisle; categories: number[]; basics: string[] }

export const GROUPS: Group[] = [
  { id: 'fruit', name: 'Плод и зеленчук', aisle: 'produce', categories: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61], basics: ['Домати', 'Краставици', 'Картофи', 'Лук', 'Чесън', 'Моркови', 'Чушки', 'Зеле', 'Маруля', 'Тиквички', 'Патладжан', 'Броколи', 'Карфиол', 'Спанак', 'Гъби', 'Магданоз', 'Копър', 'Банани', 'Ябълки', 'Лимони', 'Портокали', 'Мандарини', 'Грозде', 'Круши', 'Киви', 'Ягоди', 'Авокадо'] },
  { id: 'dairy', name: 'Мляко и яйца', aisle: 'fridge', categories: [6, 7, 8, 9, 10, 11, 12, 13, 14, 31, 32], basics: ['Прясно мляко', 'Кисело мляко', 'Сирене', 'Кашкавал', 'Яйца', 'Краве масло', 'Извара', 'Заквасена сметана', 'Готварска сметана', 'Топено сирене', 'Моцарела', 'Айран'] },
  { id: 'meat', name: 'Месо и риба', aisle: 'fridge', categories: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], basics: ['Пилешко филе', 'Пилешки бутчета', 'Цяло пиле', 'Кайма', 'Свинско месо', 'Телешко месо', 'Кебапчета', 'Кюфтета', 'Наденица', 'Кренвирши', 'Шунка', 'Салам', 'Луканка', 'Бекон', 'Скумрия', 'Сьомга', 'Риба тон'] },
  { id: 'bread', name: 'Хляб и тестени', aisle: 'pantry', categories: [1, 2, 3, 4, 5, 68], basics: ['Хляб', 'Пълнозърнест хляб', 'Тостерен хляб', 'Питки', 'Точени кори', 'Баница', 'Бутер тесто', 'Тортила'] },
  { id: 'pantry', name: 'Шкаф', aisle: 'pantry', categories: [33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 62], basics: ['Ориз', 'Боб', 'Леща', 'Спагети', 'Макарони', 'Брашно', 'Захар', 'Сол', 'Олио', 'Зехтин', 'Оцет', 'Лютеница', 'Консерва домати', 'Доматено пюре', 'Царевица', 'Грах', 'Маслини', 'Майонеза', 'Кетчуп', 'Горчица', 'Черен пипер', 'Чубрица', 'Червен пипер', 'Бакпулвер', 'Овесени ядки', 'Мед', 'Конфитюр'] },
  { id: 'sweets', name: 'Сладко и снакс', aisle: 'pantry', categories: [66, 67, 69], basics: ['Шоколад', 'Бисквити', 'Вафли', 'Кроасани', 'Сладолед', 'Чипс', 'Ядки', 'Солети', 'Корнфлейкс', 'Течен шоколад'] },
  { id: 'coffee', name: 'Кафе и чай', aisle: 'pantry', categories: [70, 71, 72], basics: ['Кафе', 'Кафе на зърна', 'Кафе капсули', 'Чай', 'Какао'] },
  { id: 'drinks', name: 'Напитки', aisle: 'pantry', categories: [73, 74, 75, 76, 77], basics: ['Минерална вода', 'Газирана вода', 'Сок', 'Кола', 'Лимонада', 'Бира', 'Бяло вино', 'Червено вино', 'Ракия'] },
  { id: 'home', name: 'За къщата', aisle: 'home', categories: [79, 85], basics: ['Тоалетна хартия', 'Кухненска хартия', 'Препарат за съдове', 'Таблетки за миялна', 'Прах за пране', 'Омекотител', 'Препарат за под', 'Препарат за баня', 'Белина', 'Гъби за съдове', 'Торби за смет', 'Фолио', 'Хартия за печене', 'Батерии', 'Крушки'] },
  { id: 'hygiene', name: 'Хигиена', aisle: 'home', categories: [80, 81, 82, 83, 84], basics: ['Паста за зъби', 'Четка за зъби', 'Шампоан', 'Душ гел', 'Сапун', 'Мокри кърпи', 'Дезодорант', 'Самобръсначки', 'Памук', 'Дамски превръзки'] },
  { id: 'baby', name: 'Бебе', aisle: 'other', categories: [63, 64, 65], basics: ['Памперси', 'Бебешко пюре', 'Бебешка каша', 'Адаптирано мляко'] },
  { id: 'other', name: 'Друго', aisle: 'other', categories: [78], basics: ['Храна за котки', 'Храна за кучета', 'Котешка тоалетна', 'Цигари'] },
]

export const basicKey = (name: string) => `basic:${name.toLowerCase()}`
export const basicsOf = (g: Group): Product[] => g.basics.map((title) => ({ key: basicKey(title), title, chains: [], price: null, category: 0 }))
export const aisleOf = (p: Product): Aisle =>
  GROUPS.find((g) => (p.category ? g.categories.includes(p.category) : g.basics.includes(p.title)))?.aisle ?? 'other'

/** "Billa" or "Kaufland, Lidl"; empty when every store has it. */
export const onlyIn = (chains: string[]) =>
  chains.length === 0 || chains.length === 3 ? '' : (Object.keys(CHAINS) as Chain[]).filter((c) => chains.includes(c)).map((c) => CHAINS[c]).join(', ')

/** Words for a search; punctuation would break the database filter. */
export const searchWords = (q: string) => q.toLowerCase().replace(/[^a-zа-я0-9 ]/gi, ' ').split(/\s+/).filter((w) => w.length > 1).slice(0, 5)

export const latin = (w: string) => [...w].map((c) => CYR[c] ?? c).join('')

/** Best matches first: the title starts with the word, then has it as a whole word, then anywhere. */
export function rank(items: Product[], words: string[]) {
  const score = (p: Product) => {
    const parts = p.title.toLowerCase().split(/[^a-zа-я0-9]+/)
    return words.reduce((n, w) => n + (parts[0] === w ? 0 : parts.includes(w) ? 1 : parts.some((x) => x.startsWith(w)) ? 2 : 3), 0)
  }
  return items.map((p) => ({ p, n: score(p) })).sort((a, b) => a.n - b.n).map((x) => x.p)
}
