import type { Chain } from './catalog'
import { findByStore, findPrice } from './pricing'
import { supabase } from './supabase'
import type { Unit } from './units'

export type { Found } from './pricing'
export const storePrice = (key: string, title: string, unit: Unit, store: Chain | null) => findPrice(supabase, key, title, unit, store)
export const pricesByStore = (key: string, title: string, unit: Unit) => findByStore(supabase, key, title, unit)
