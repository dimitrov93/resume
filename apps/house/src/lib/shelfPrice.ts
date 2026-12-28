import { chainNames, groupOf, hasUsualPrice, priceNow, unitOf, type Chain, type Product } from './catalog'
import { fromAbout, fromStore } from './source'
import type { Found } from './storePrice'
import { typicalPrice } from './typical'
import { usualProduct } from './units'

/** The price of a product in the catalog: its own, else the usual one among the loaded products, else an approximate one. `loaded` is null when there is nothing to look in. */
export function shelfPrice(p: Product, chain: Chain | null, loaded: Product[] | null): Found | null {
  const price = priceNow(p)
  if (price !== null) {
    const sellers = p.offer ? [p.offer_chain!] : chain ? [chain] : p.chains
    return { price, price_from: `${chainNames(sellers)}: ${p.title}` }
  }
  const categories = groupOf(p)?.categories ?? []
  const usual = loaded && hasUsualPrice(p) ? usualProduct(p.title, unitOf(p), loaded.filter((x) => categories.includes(x.category)).map((x) => ({ ...x, price: priceNow(x) }))) : null
  if (usual) return { price: usual.price, price_from: fromStore(chain ?? usual.product.offer_chain ?? usual.product.chains[0], usual.product.title) }
  const about = typicalPrice(p.title, unitOf(p))
  return about && { price: about.price, price_from: fromAbout(about.shop) }
}
