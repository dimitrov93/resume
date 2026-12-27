import { groupOf, hasUsualPrice, priceNow, type Product } from './catalog'
import { supabase } from './supabase'
import { priceFor, usualPrice, type Unit } from './units'

/** The store price of one product for this unit, or the usual price of a plain one. Null when the stores do not report it. */
export async function storePrice(key: string, title: string, unit: Unit): Promise<number | null> {
  if (!key.startsWith('basic:')) {
    const { data } = await supabase.from('products').select('title, category, price, offer, card_price').eq('key', key).limit(1)
    const product = data?.[0] as Product | undefined
    return product ? priceFor({ ...product, price: priceNow(product) }, unit) : null
  }
  const plain: Product = { key, title, chains: [], price: null, category: 0 }
  const group = groupOf(plain)
  if (!group || !hasUsualPrice(plain)) return null
  const { data } = await supabase.from('products').select('title, category, price').in('category', group.categories).order('title').limit(1000)
  return usualPrice(title, unit, (data ?? []) as Product[])
}
