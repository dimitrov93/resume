import { CYR } from '../../supabase/functions/sync-products/names.ts'
import type { Aisle } from './types'
import { keysOf } from './text.ts'
import { unitOfTitle, type Unit } from './units.ts'

export type Chain = 'kaufland' | 'lidl' | 'billa' | 'bogat' | 'lilly' | 'dm' | 'pharmacy' | 'lito'
export const CHAINS: Record<Chain, string> = { kaufland: 'Kaufland', lidl: 'Lidl', billa: 'Billa', bogat: 'Богат Беден', lilly: 'Lilly', dm: 'dm', pharmacy: 'Аптеки', lito: 'Лито' }
export const CHAIN_IDS = keysOf(CHAINS)
export const chainNames = (chains: Chain[]) => chains.map((c) => CHAINS[c]).join(', ')
/** The answers to "where will you shop?". */
export const STORES = [{ value: null as Chain | null, label: 'Всички магазини' }, ...CHAIN_IDS.map((value) => ({ value: value as Chain | null, label: CHAINS[value] }))]
export type Product = { key: string; title: string; chains: Chain[]; price: number | null; category: number; seen_on?: string } & Partial<Offer>
/** `offer` is a promotion for everybody, `card_price` needs Kaufland Card or Lidl Plus. */
type Offer = { offer: number | null; offer_chain: Chain | null; offer_until: string | null; card_price: number | null; card_chain: Chain | null }
export const PRODUCT_FIELDS = 'key, title, chains, price, category, seen_on, offer, offer_chain, offer_until, card_price, card_chain'
/** What the product costs today. */
export const priceNow = (p: Pick<Product, 'price' | 'offer' | 'card_price'>) => p.offer ?? p.price ?? p.card_price ?? null
/** The chip with all promotions; it is not a group of its own. */
export const OFFERS = 'offers'
/** Medicines; only the pharmacies have them. Their prices come from a few chains, so they count as one store with the middle price. */
export const PHARMACY = 'pharmacy'
/** Stores that have only a part of what people buy: the drugstores, the pharmacies, Лито, and Богат Беден, which reports little fruit and meat. */
const SIDE_STORES: Partial<Record<Chain, string[]>> = { bogat: [OFFERS, 'fruit', 'dairy', 'meat', 'bread', 'pantry', 'sweets', 'coffee', 'drinks', 'home', 'hygiene', 'baby', 'other'], lilly: [OFFERS, 'hygiene', 'baby', 'home'], dm: ['hygiene', 'baby', 'home', 'coffee'], pharmacy: [PHARMACY], lito: [OFFERS, 'toys', 'party', 'school', 'baby'] }
/** Groups that no food store has. */
const SIDE_GROUPS = [PHARMACY, 'toys', 'party', 'school']
export const isSideStore = (chain: Chain) => chain in SIDE_STORES
/** The stores worth asking about a group of products; all of them for a search. */
export const storesFor = (groupId: string | null) => STORES.filter(({ value }) => !value || !groupId || (SIDE_STORES[value]?.includes(groupId) ?? !SIDE_GROUPS.includes(groupId)))
/** The only store that has a group, so there is nothing to choose there. */
export const onlyStoreFor = (groupId: string | null) => {
  const [, first, second] = storesFor(groupId)
  return second ? null : first.value
}
/** Sold in all big food stores, so there is no need to say where. */
export const isEverywhere = (chains: string[]) => CHAIN_IDS.every((c) => isSideStore(c) || chains.includes(c))

/** `categories` are the numbers in the official price data, and from 201 those of the stores' own offer pages; `basics` are plain everyday names sold in all food stores. */
export type Group = { id: string; name: string; aisle: Aisle; categories: number[]; basics: string[] }

export const GROUPS: Group[] = [
  { id: 'fruit', name: 'Плод и зеленчук', aisle: 'produce', categories: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 201], basics: ['Домати', 'Краставици', 'Картофи', 'Лук', 'Чесън', 'Моркови', 'Чушки', 'Зеле', 'Маруля', 'Тиквички', 'Патладжан', 'Броколи', 'Карфиол', 'Спанак', 'Гъби', 'Магданоз', 'Копър', 'Банани', 'Ябълки', 'Лимони', 'Портокали', 'Мандарини', 'Грозде', 'Круши', 'Киви', 'Ягоди', 'Авокадо', 'Чери домати', 'Червен лук', 'Зелен лук', 'Праз', 'Червено цвекло', 'Репички', 'Целина', 'Сладки картофи', 'Тиква', 'Айсберг', 'Рукола', 'Зелен фасул', 'Царевица на кочан', 'Люти чушки', 'Джинджифил', 'Босилек', 'Мента', 'Лайм', 'Грейпфрут', 'Манго', 'Ананас', 'Нар', 'Райска ябълка', 'Праскови', 'Нектарини', 'Кайсии', 'Сливи', 'Череши', 'Боровинки', 'Малини', 'Диня', 'Пъпеш', 'Бейби спанак', 'Салатен микс', 'Червено зеле'] },
  { id: 'dairy', name: 'Мляко и яйца', aisle: 'fridge', categories: [6, 7, 8, 9, 10, 11, 12, 13, 14, 31, 32, 202], basics: ['Прясно мляко', 'Кисело мляко', 'Сирене', 'Кашкавал', 'Яйца', 'Краве масло', 'Извара', 'Заквасена сметана', 'Готварска сметана', 'Топено сирене', 'Моцарела', 'Айран', 'Маргарин', 'Крема сирене', 'Пармезан', 'Козе сирене', 'Овче сирене', 'Растително мляко', 'Скир', 'Плодово мляко', 'Протеиново мляко', 'Сметана за кафе', 'Ядково мляко', 'Рикота', 'Кварк', 'Бурата'] },
  { id: 'meat', name: 'Месо и риба', aisle: 'fridge', categories: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 203], basics: ['Пилешко филе', 'Пилешки бутчета', 'Цяло пиле', 'Кайма', 'Свинско месо', 'Телешко месо', 'Кебапчета', 'Кюфтета', 'Наденица', 'Кренвирши', 'Шунка', 'Салам', 'Луканка', 'Бекон', 'Скумрия', 'Сьомга', 'Риба тон', 'Пуешко филе', 'Свински врат', 'Свински ребра', 'Агнешко месо', 'Дроб', 'Суджук', 'Прошуто', 'Пастет', 'Пъстърва', 'Ципура', 'Лаврак', 'Скариди', 'Хумус', 'Тофу', 'Телешка кайма'] },
  { id: 'bread', name: 'Хляб и тестени', aisle: 'pantry', categories: [1, 2, 3, 4, 5, 68, 204], basics: ['Хляб', 'Пълнозърнест хляб', 'Тостерен хляб', 'Питки', 'Точени кори', 'Баница', 'Бутер тесто', 'Тортила', 'Багета', 'Хлебчета за бургер', 'Хлебчета за хотдог', 'Козунак', 'Сухари', 'Галета', 'Ръжен хляб'] },
  { id: 'pantry', name: 'Шкаф', aisle: 'pantry', categories: [33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 62, 205], basics: ['Ориз', 'Боб', 'Леща', 'Спагети', 'Макарони', 'Брашно', 'Захар', 'Сол', 'Олио', 'Зехтин', 'Оцет', 'Лютеница', 'Консерва домати', 'Доматено пюре', 'Царевица', 'Грах', 'Маслини', 'Майонеза', 'Кетчуп', 'Горчица', 'Черен пипер', 'Чубрица', 'Червен пипер', 'Бакпулвер', 'Овесени ядки', 'Мед', 'Конфитюр', 'Кускус', 'Булгур', 'Киноа', 'Нахут', 'Червена леща', 'Царевично брашно', 'Грис', 'Нишесте', 'Кафява захар', 'Подсладител', 'Мая', 'Сода бикарбонат', 'Ванилия', 'Канела', 'Шарена сол', 'Дафинов лист', 'Бульон', 'Кисели краставички', 'Туршия', 'Консервирани гъби', 'Лимонов сок', 'Балсамов оцет', 'Соев сос', 'Лют сос', 'Песто', 'Сос за паста', 'Мюсли', 'Фъстъчено масло', 'Тахан', 'Стафиди', 'Гранола', 'Чиа', 'Конопено семе', 'Кленов сироп', 'Протеин на прах', 'Кокосови стърготини', 'Доматен сос', 'Червен боб'] },
  { id: 'frozen', name: 'Замразени', aisle: 'fridge', categories: [213], basics: ['Замразени зеленчуци', 'Замразени картофи', 'Замразена пица', 'Рибни пръчици', 'Сладолед', 'Замразена риба', 'Замразени плодове', 'Замразени боровинки'] },
  { id: 'sweets', name: 'Сладко и снакс', aisle: 'pantry', categories: [66, 67, 69, 206], basics: ['Шоколад', 'Бисквити', 'Вафли', 'Кроасани', 'Чипс', 'Ядки', 'Солети', 'Корнфлейкс', 'Течен шоколад', 'Бонбони', 'Дъвки', 'Желирани бонбони', 'Кексчета', 'Десертчета', 'Торта', 'Халва', 'Локум', 'Пуканки', 'Крекери', 'Гризини', 'Фъстъци', 'Орехи', 'Бадеми', 'Кашу', 'Лешници', 'Слънчоглед', 'Фурми', 'Зърнени барчета', 'Кедрови ядки', 'Пекан', 'Макадамия', 'Черен шоколад', 'Оризовки'] },
  { id: 'coffee', name: 'Кафе и чай', aisle: 'pantry', categories: [70, 71, 72, 207], basics: ['Кафе', 'Кафе на зърна', 'Кафе капсули', 'Чай', 'Какао', 'Разтворимо кафе', 'Мляно кафе', 'Кафе дози', 'Зелен чай', 'Билков чай', 'Горещ шоколад'] },
  { id: 'drinks', name: 'Напитки', aisle: 'pantry', categories: [73, 74, 75, 76, 77, 208], basics: ['Минерална вода', 'Газирана вода', 'Сок', 'Кола', 'Лимонада', 'Бира', 'Бяло вино', 'Червено вино', 'Ракия', 'Портокалов сок', 'Студен чай', 'Енергийна напитка', 'Тоник', 'Боза', 'Безалкохолна бира', 'Розе', 'Пенливо вино', 'Уиски', 'Водка', 'Джин'] },
  { id: 'home', name: 'За къщата', aisle: 'home', categories: [79, 85, 209], basics: ['Тоалетна хартия', 'Кухненска хартия', 'Препарат за съдове', 'Таблетки за миялна', 'Прах за пране', 'Омекотител', 'Препарат за под', 'Препарат за баня', 'Белина', 'Гъби за съдове', 'Торби за смет', 'Фолио', 'Хартия за печене', 'Батерии', 'Крушки', 'Прах за бяло пране', 'Гел за пране', 'Препарат за петна', 'Препарат за стъкло', 'Препарат за тоалетна', 'Препарат за варовик', 'Сол за миялна', 'Гланц за миялна', 'Универсални кърпи', 'Гумени ръкавици', 'Салфетки', 'Пликове за фризер', 'Стреч фолио', 'Ароматизатор', 'Свещи', 'Кибрит', 'Чаши за еднократна употреба'] },
  { id: 'hygiene', name: 'Хигиена', aisle: 'home', categories: [80, 81, 82, 83, 84, 210], basics: ['Паста за зъби', 'Четка за зъби', 'Шампоан', 'Душ гел', 'Сапун', 'Мокри кърпи', 'Дезодорант', 'Самобръсначки', 'Памук', 'Дамски превръзки', 'Балсам за коса', 'Течен сапун', 'Вода за уста', 'Конец за зъби', 'Пяна за бръснене', 'Крем за ръце', 'Крем за лице', 'Клечки за уши', 'Тампони', 'Дневни превръзки', 'Мицеларна вода', 'Лепенки', 'Боя за коса'] },
  { id: 'baby', name: 'Бебе', aisle: 'other', categories: [63, 64, 65, 211, 304], basics: ['Памперси', 'Бебешко пюре', 'Бебешка каша', 'Адаптирано мляко', 'Бебешки мокри кърпи', 'Бебешки сок', 'Бебешки бисквити', 'Бебешки шампоан', 'Крем за подсичане'] },
  { id: PHARMACY, name: 'Аптека', aisle: 'other', categories: [86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101], basics: ['Парацетамол', 'Аналгин', 'Аспирин', 'Нурофен', 'Сироп за кашлица', 'Спрей за нос', 'Таблетки за гърло', 'Медицински спирт', 'Йодасепт', 'Пробиотик', 'Витамин C', 'Витамин D', 'Магнезий', 'Марли и бинт', 'Термометър'] },
  { id: 'toys', name: 'Играчки', aisle: 'other', categories: [301], basics: ['Пъзел', 'Конструктор', 'Кукла', 'Настолна игра', 'Плюшена играчка', 'Топка', 'Пластилин', 'Подарък за дете'] },
  { id: 'party', name: 'Парти', aisle: 'other', categories: [302], basics: ['Балони', 'Свещички за торта', 'Парти шапки', 'Чинийки', 'Чашки', 'Парти салфетки', 'Покривка', 'Конфети'] },
  { id: 'school', name: 'За ученика', aisle: 'other', categories: [303], basics: ['Раница', 'Несесер', 'Тетрадки', 'Химикалки', 'Моливи', 'Флумастери', 'Блок за рисуване', 'Лепило'] },
  { id: 'other', name: 'Друго', aisle: 'other', categories: [78, 212], basics: ['Храна за котки', 'Храна за кучета', 'Котешка тоалетна', 'Цигари', 'Лакомства за кучета', 'Лакомства за котки', 'Цветя', 'Подаръчна торбичка'] },
]

const BASIC = 'basic:'
export const basicKey = (name: string) => BASIC + name.toLowerCase()
export const isBasic = (key: string) => key.startsWith(BASIC)
/** An everyday product without a brand. */
export const basicProduct = (title: string, key = basicKey(title)): Product => ({ key, title, chains: [], price: null, category: 0 })
export const basicsOf = (g: Group) => g.basics.map((title) => basicProduct(title))
/** An item typed by hand counts as the plain product with that name. */
export const keyOfItem = (i: { product_key: string | null; name: string }) => i.product_key ?? basicKey(i.name)

const BY_KG = new Set('Домати|Чери домати|Краставици|Картофи|Сладки картофи|Лук|Червен лук|Моркови|Чушки|Люти чушки|Зеле|Тиквички|Тиква|Патладжан|Броколи|Карфиол|Спанак|Червено цвекло|Целина|Праз|Зелен фасул|Банани|Ябълки|Лимони|Портокали|Мандарини|Грейпфрут|Грозде|Круши|Киви|Ягоди|Нар|Райска ябълка|Праскови|Нектарини|Кайсии|Сливи|Череши|Диня|Пъпеш|Пилешко филе|Пилешки бутчета|Цяло пиле|Кайма|Свинско месо|Телешко месо|Пуешко филе|Свински врат|Свински ребра|Агнешко месо|Дроб|Телешка кайма|Червено зеле|Скумрия|Сьомга|Пъстърва|Ципура|Лаврак'.toLowerCase().split('|'))
const BY_GRAM = new Set(['чесън', 'гъби', 'джинджифил', 'боровинки', 'малини', 'бадеми', 'орехи', 'лешници', 'кедрови ядки', 'пекан', 'макадамия'])
/** The unit people buy it in, so nobody has to choose. */
export const unitOf = (p: { title: string; category: number }): Unit => {
  if (p.category) return unitOfTitle(p.title, p.category)
  const name = p.title.toLowerCase()
  return BY_KG.has(name) ? 'kg' : BY_GRAM.has(name) ? 'g' : 'pc'
}
/** Stores report these only as a flavour, an ingredient or something else by the same name, so their data gives a wrong price. */
const NOT_PRICED = new Set('Ядки|Бадеми|Лешници|Орехи|Фъстъци|Торта|Мед|Стафиди|Памук|Какао|Маслини|Риба тон|Фурми|Доматен сос|Кукла|Топка'.toLowerCase().split('|'))
export const hasUsualPrice = (p: Product) => !NOT_PRICED.has(p.title.toLowerCase())
export const groupOf = (p: Product) => GROUPS.find((g) => (p.category ? g.categories.includes(p.category) : g.basics.includes(p.title)))
export const aisleOf = (p: Product): Aisle => groupOf(p)?.aisle ?? 'other'

/** "Billa" or "Kaufland, Lidl"; empty when every food store has it. */
export const onlyIn = (chains: string[]) =>
  chains.length === 0 || isEverywhere(chains) ? '' : chainNames(CHAIN_IDS.filter((c) => chains.includes(c)))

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
