// Loads one chain's products from the Consumer Protection Commission's open data (kolkostruva.bg/opendata).
// With { source: 'web' } it loads the public offers of Kaufland or Lidl instead.
// pg_cron calls it every night with a token, once per chain to stay inside the CPU limit.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { unzipSync } from 'npm:fflate@0.8.2'
import { keyOf, tidy } from './names.ts'
import { readKaufland, readLidl, type Offer } from './offers.ts'

const CHAINS: Record<string, RegExp> = { kaufland: /кауфланд|kaufland/i, lidl: /лидл|lidl/i, billa: /билл?а|billa/i }
const LAST_CATEGORY = 101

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

// deno-lint-ignore no-explicit-any -- the client is not typed with the schema
async function loadOffers(db: any, chain: string) {
  try {
    const offers = await fetchOffers(chain)
    // A page that suddenly has almost nothing has changed its shape; keep what is there.
    if (offers.length < 50) return Response.json({ error: 'too few offers', chain, offers: offers.length }, { status: 502 })
    const official = new Set<string>()
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from('store_products').select('code').eq('chain', chain).eq('source', 'kzp').order('code').range(from, from + 999)
      if (error) throw error
      for (const row of data) official.add(row.code)
      if (data.length < 1000) break
    }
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
    const save = async (table: string, rows: object[]) => {
      for (let i = 0; i < rows.length; i += 500) {
        const { error } = await db.from(table).upsert(rows.slice(i, i + 500))
        if (error) throw error
      }
    }
    await save('store_products', [...products.values()])
    await save('store_offers', [...prices.values()])
    const { error } = await db.rpc('tidy_web_products')
    if (error) throw error
    return Response.json({ chain, offers: prices.size, newProducts: products.size })
  } catch (e) {
    return Response.json({ error: (e as Error).message, chain }, { status: 502 })
  }
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { chain, token, source } = await req.json().catch(() => ({}))
  const { data: ok } = await db.rpc('is_sync_token', { token: String(token ?? '') })
  if (!ok) return new Response('Forbidden', { status: 403 })
  if (!CHAINS[chain]) return new Response('Unknown chain', { status: 400 })

  if (source === 'web') return loadOffers(db, chain)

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
    const file = Object.values(unzipSync(bytes, { filter: (f) => CHAINS[chain].test(real(f.name)) }))[0]
    if (!file) continue

    const lines = utf8.decode(file).split('\n')
    const head = cells(lines[0].replace(/^\ufeff/, '')).map((h) => h.trim().toLowerCase())
    const col = (word: string) => head.findIndex((h) => h.includes(word))
    const [iName, iCode, iCat, iPrice, iPromo] = [col('наименование'), col('код'), col('категор'), col('дребно'), col('промоц')]
    if (Math.min(iName, iCode, iCat, iPrice) < 0) return Response.json({ error: 'columns', head }, { status: 502 })

    const rows = new Map<string, object>()
    for (let i = 1; i < lines.length; i++) {
      const r = cells(lines[i])
      const code = r[iCode]?.trim()
      const name = r[iName]?.replace(/\s+/g, ' ').trim()
      if (!code || !name || rows.has(code)) continue
      const category = Number(r[iCat]?.trim())
      // A few rows come with broken quotes and shifted columns.
      if (!Number.isInteger(category) || category < 1 || category > LAST_CATEGORY) continue
      const title = tidy(name, chain)
      rows.set(code, { chain, code, name, title, key: keyOf(title, category), category, price: money(r[iPrice]), promo: iPromo < 0 ? null : money(r[iPromo]), source: 'kzp', seen_on: day })
    }
    const list = [...rows.values()]
    for (let i = 0; i < list.length; i += 500) {
      const { error } = await db.from('store_products').upsert(list.slice(i, i + 500))
      if (error) return Response.json({ error: error.message }, { status: 500 })
    }
    return Response.json({ chain, day, products: list.length })
  }
  return Response.json({ error: 'no data in the last 7 days', chain }, { status: 502 })
})
