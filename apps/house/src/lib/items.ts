import { keyOfItem, type Chain } from './catalog.ts'
import type { Data } from './rows.ts'
import type { Item } from './types.ts'

/** The list that is always there. It has no row in the database, so its id is null. */
export const MAIN_LIST = 'Пазар'
export const allLists = (data: Data) => [{ id: null as string | null, name: MAIN_LIST }, ...data.shopping_lists]
export const listUrl = (id: string | null) => (id ? `/pazar?list=${id}` : '/pazar')
export const recipeUrl = (id: string) => `/pazar/recepti?id=${id}`
/** The page of a list or a recipe for adding products; `shelf` is a group of products. */
export const addUrl = (base: string, shelf = 'all') => `${base}${base.includes('?') ? '&' : '?'}add=${shelf}`

/** What is still to be bought: everywhere, on one list, or in one recipe. */
export const openItems = (data: Data) => data.shopping.filter((s) => !s.bought_at)
export const itemsOnList = (data: Data, list: string | null) => openItems(data).filter((s) => s.list_id === list)
export const itemsOfRecipe = (data: Data, recipe: string) => data.recipe_items.filter((i) => i.recipe_id === recipe)

/** Products of one list can be for different stores. */
export const isMixed = (items: object[]) => new Set(items.map((i) => (i as { store?: Chain | null }).store ?? null)).size > 1
/** The store everything on a list is for, or null when it is for any store or for several. */
export const storeOf = (items: { store?: Chain | null }[]) => (items.length && !isMixed(items) ? (items[0].store ?? null) : null)

export const findItem = <T extends Item>(items: T[], key: string) => items.find((i) => keyOfItem(i) === key)
