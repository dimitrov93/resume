import { keyOfItem, type Chain } from './catalog.ts'
import type { Data } from './rows.ts'
import type { Item } from './types.ts'

const withParam = (base: string, name: string, value: string) => `${base}${base.includes('?') ? '&' : '?'}${name}=${value}`

/** The list that is always there. It has no row in the database, so its id is null. */
export const MAIN_LIST = 'Пазар'
export const allLists = (data: Data) => [{ id: null as string | null, name: MAIN_LIST }, ...data.shopping_lists]
export const listUrl = (id: string | null) => (id ? `/pazar?list=${id}` : '/pazar')
/** What is on a list, to change it and to go shopping. */
export const basketUrl = (id: string | null) => withParam(listUrl(id), 'kosh', '1')
/** The products of one store, for adding to a list. */
export const storeUrl = (id: string | null, chain: Chain) => withParam(listUrl(id), 'magazin', chain)
/** Where the AI is told what to put on a list. */
export const aiUrl = (id: string | null) => (id ? `/pazar/ai?list=${id}` : '/pazar/ai')
/** What the AI found and is not on a list yet. */
export const draftUrl = (draft: string, list: string | null) => withParam(aiUrl(list), 'chernova', draft)
/** Where the AI is told what has to be done. */
export const AI_TASKS = '/zadachi/ai'
export const taskDraftUrl = (draft: string) => withParam(AI_TASKS, 'chernova', draft)
export const recipeUrl = (id: string) => `/pazar/recepti?id=${id}`
/** The page of a recipe for adding products; `shelf` is a group of products. */
export const addUrl = (base: string, shelf = 'all') => withParam(base, 'add', shelf)

/** What is still to be bought: everywhere, on one list, or in one recipe. */
export const openItems = (data: Data) => data.shopping.filter((s) => !s.bought_at)
export const itemsOnList = (data: Data, list: string | null) => openItems(data).filter((s) => s.list_id === list)
export const itemsOfRecipe = (data: Data, recipe: string) => data.recipe_items.filter((i) => i.recipe_id === recipe)

/** Products of one list can be for different stores. */
export const isMixed = (items: object[]) => new Set(items.map((i) => (i as { store?: Chain | null }).store ?? null)).size > 1
/** The store everything on a list is for, or null when it is for any store or for several. */
export const storeOf = (items: { store?: Chain | null }[]) => (items.length && !isMixed(items) ? (items[0].store ?? null) : null)

export const findItem = <T extends Item>(items: T[], key: string) => items.find((i) => keyOfItem(i) === key)
