// Loads one chain's products from the Consumer Protection Commission's open data (kolkostruva.bg/opendata).
// Лито is not there: it comes from its own shop page.
// With { source: 'web' } it loads the public offers of Kaufland or Lidl instead.
// pg_cron calls it every morning with a token, once per chain to stay inside the CPU limit.
import { unzipSync } from 'npm:fflate@0.8.2'
import { allRows, serve, upsertAll, type Db } from '../_shared/job.ts'
import { spell } from './bogat.ts'
import { isLastPage, litoPage, readLito, type LitoProduct } from './lito.ts'
import { keyOf, tidy, unbreak } from './names.ts'
import { readKaufland, readLidl, type Offer } from './offers.ts'
import { readMedicines } from './pharmacy.ts'

const CHAINS: Record<string, RegExp> = { kaufland: /кауфланд|kaufland/i, lidl: /лидл|lidl/i, billa: /билл?а|billa/i, bogat: /богат беден/i, lilly: /lilly|лили дрогерие/i, dm: /дм българия/i, pharmacy: /аптек|фарм/i }
const LAST_CATEGORY = 101
/** A page of offers with fewer than this has changed its shape. */
const FEWEST_OFFERS = 50
/** Лито has about 1000 products. */
const LITO_PAGES = 40

function cells(line: string): string[] {
  const out: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (line[i + 1] === '"') cell += line[++i]
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',' || c === ';') {
      out.push(cell)
      cell = ''
    } else cell += c
  }
  out.push(cell)
  return out
}
const money = (s = '') => {
  const n = Number(s.trim().replace(',', '.'))
  return n > 0 && n < 10000 ? n : null
}

const HEADERS = { 'User-Agent': 'house-shopping-list/1.0 (private household app, once a day)' }
async function get(url: string) {
  const res = await fetch(url, { headers: HEADERS })
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`)
  return res
}
async function fetchOffers(chain: string): Promise<Offer[]> {
  if (chain === 'kaufland') return readKaufland(await (await get('https://www.kaufland.bg/aktualni-predlozheniya/oferti.html')).text())
  if (chain !== 'lidl') return []
  const offers: Offer[] = []
  for (let offset = 0, total = 1; offset < total && offset < 1500; ) {
    const page = await (await get(`https://www.lidl.bg/q/api/search?assortment=BG&locale=bg_BG&version=v2.0.0&fetchsize=60&offset=${offset}&category.id=10068374`)).json()
    if (!page.items?.length) break
    offers.push(...readLidl(page.items))
    offset += page.items.length
    total = page.numFound
  }
  return offers
}

/** Loads the store's own offer page. */
async function loadOffers(db: Db, chain: string) {
  const offers = await fetchOffers(chain)
  // Keep what is there.
  if (offers.length < FEWEST_OFFERS) return Response.json({ error: 'too few offers', chain, offers: offers.length }, { status: 502 })
  const official = new Set((await allRows((from, to) => db.from('store_products').select('code').eq('chain', chain).eq('source', 'kzp').order('code').range(from, to))).map((row) => row.code as string))
  const today = new Date().toISOString().slice(0, 10)
  const products = new Map<string, object>()
  const prices = new Map<string, object>()
  for (const o of offers.sort((a, b) => a.starts.localeCompare(b.starts))) {
    const code = [o.code, ...o.codes].find((c) => official.has(c)) ?? o.code
    if (!official.has(code)) {
      if (o.category === null) continue
      const title = tidy(o.title, chain)
      products.set(code, { chain, code, name: o.title, title, key: keyOf(title, o.category), category: o.category, price: o.old ?? o.price, promo: null, source: 'web', seen_on: today })
    }
    prices.set(`${code} ${o.starts}`, { chain, code, starts: o.starts, ends: o.ends, price: o.price, card_price: o.card })
  }
  await upsertAll(db, 'store_products', [...products.values()])
  await upsertAll(db, 'store_offers', [...prices.values()])
  const { error } = await db.rpc('tidy_web_products')
  if (error) throw error
  return Response.json({ chain, offers: prices.size, newProducts: products.size })
}

type Row = { name: string; category: number; price: number | null; promo: number | null }
/** The products in the file of one chain by code; null when its columns are not the known ones. */
function readFile(text: string) {
  const lines = text.split('\n')
  const head = cells(lines[0].replace(/^\ufeff/, '')).map((h) => h.trim().toLowerCase())
  const col = (word: string) => head.findIndex((h) => h.includes(word))
  const [iName, iCode, iCat, iPrice, iPromo] = [col('наименование'), col('код'), col('категор'), col('дребно'), col('промоц')]
  if (Math.min(iName, iCode, iCat, iPrice) < 0) return null

  const rows = new Map<string, Row>()
  for (let i = 1; i < lines.length; i++) {
    const r = cells(lines[i])
    const code = r[iCode]?.trim()
    const name = r[iName]?.trim()
    if (!code || !name || rows.has(code)) continue
    const category = Number(r[iCat]?.trim())
    // A few rows come with broken quotes and shifted columns.
    if (!Number.isInteger(category) || category < 1 || category > LAST_CATEGORY) continue
    rows.set(code, { name, category, price: money(r[iPrice]), promo: iPromo < 0 ? null : money(r[iPromo]) })
  }
  return rows
}

/** What goes in the catalog: the products of a chain, or one list of medicines from all pharmacies. */
function catalogOf(chain: string, files: Map<string, Row>[]) {
  if (chain === 'pharmacy') return readMedicines(files.map((rows) => [...rows.values()])).map((m) => {
    const key = keyOf(m.title, m.category)
    return { ...m, name: m.title, code: key, key, promo: null }
  })
  const rows = [...files[0]]
  const names = rows.map(([, p]) => p.name)
  const readable = chain === 'lilly' ? unbreak(names) : chain === 'bogat' ? rows.map(([, p]) => spell(p.name, p.category)) : names
  return rows.map(([code, p], i) => {
    const title = tidy(readable[i], chain)
    return { ...p, name: p.name.replace(/\s+/g, ' '), code, title, key: keyOf(title, p.category) }
  })
}

/** Loads the newest official price file, usually yesterday's. */
async function loadOfficial(db: Db, chain: string) {
  for (let back = 0; back < 7; back++) {
    const day = new Date(Date.now() - back * 864e5).toISOString().slice(0, 10)
    const res = await fetch(`https://kolkostruva.bg/opendata_files/${day}.zip`)
    if (!res.ok) {
      await res.body?.cancel()
      continue
    }
    const bytes = new Uint8Array(await res.arrayBuffer())
    const utf8 = new TextDecoder()
    // Older zip tools leave names without the UTF-8 flag; fflate then returns raw bytes as Latin-1.
    const real = (n: string) => (/[^\u0000-\u00ff]/.test(n) ? n : utf8.decode(Uint8Array.from(n, (c) => c.charCodeAt(0))))
    const found = Object.values(unzipSync(bytes, { filter: (f) => CHAINS[chain].test(real(f.name)) }))
    if (!found.length) continue

    const files = found.map((file) => readFile(utf8.decode(file))).filter((rows) => rows !== null)
    if (!files.length) return Response.json({ error: 'columns', chain }, { status: 502 })
    const products = catalogOf(chain, files)
    await upsertAll(db, 'store_products', products.map((p) => ({ ...p, chain, source: 'kzp', seen_on: day })))
    return Response.json({ chain, day, products: products.length })
  }
  return Response.json({ error: 'no data in the last 7 days', chain }, { status: 502 })
}

/** Loads all products of Лито, one page after another. */
async function loadLito(db: Db) {
  const found: LitoProduct[] = []
  for (let page = 1; page <= LITO_PAGES; page++) {
    const part = await (await get(litoPage(page))).json()
    found.push(...part)
    if (isLastPage(part)) break
  }
  const products = readLito(found)
  if (products.length < FEWEST_OFFERS) return Response.json({ error: 'too few products', chain: 'lito', products: products.length }, { status: 502 })
  const day = new Date().toISOString().slice(0, 10)
  await upsertAll(db, 'store_products', products.map((p) => ({ ...p, chain: 'lito', source: 'web', seen_on: day })))
  return Response.json({ chain: 'lito', day, products: products.length })
}

serve((db, { chain, source }) => {
  if (chain === 'lito') return loadLito(db)
  if (!CHAINS[chain]) return Promise.resolve(new Response('Unknown chain', { status: 400 }))
  return source === 'web' ? loadOffers(db, chain) : loadOfficial(db, chain)
})
