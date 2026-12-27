// Puts today's prices on the open shopping lists and in the recipes. pg_cron calls it every morning, after the stores are loaded.
// It uses the same rules as the app, so it is deployed as one file:
//   npx esbuild supabase/functions/update-prices/index.ts --bundle --format=esm --external:npm:* --charset=utf8
import { createClient } from 'npm:@supabase/supabase-js@2'
import { basicKey, type Chain } from '../../../src/lib/catalog.ts'
import { findPrice, type Found } from '../../../src/lib/pricing.ts'
import { OWN } from '../../../src/lib/source.ts'
import type { Unit } from '../../../src/lib/units.ts'

type Item = { id: string; household_id: string; name: string; unit: Unit; price: number | null; price_from: string | null; product_key: string | null; store?: Chain | null }
const FIELDS = 'id, household_id, name, unit, price, price_from, product_key'

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { token } = await req.json().catch(() => ({}))
  const { data: ok } = await db.rpc('is_sync_token', { token: String(token ?? '') })
  if (!ok) return new Response('Forbidden', { status: 403 })

  // deno-lint-ignore no-explicit-any -- one page of any of the tables
  async function all(page: (from: number) => any) {
    const rows = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await page(from)
      if (error) throw error
      rows.push(...data)
      if (data.length < 1000) return rows
    }
  }

  try {
    const own = new Set((await all((n) => db.from('product_settings').select('household_id, product_key').not('price', 'is', null).order('id').range(n, n + 999))).map((s) => `${s.household_id} ${s.product_key}`))
    const lists: Item[] = await all((n) => db.from('shopping').select(`${FIELDS}, store`).is('bought_at', null).order('id').range(n, n + 999))
    const recipes: Item[] = await all((n) => db.from('recipe_items').select(FIELDS).order('id').range(n, n + 999))
    const keyOf = (i: Item) => i.product_key ?? basicKey(i.name)
    const jobs = [
      ...lists.filter((i) => !own.has(`${i.household_id} ${keyOf(i)}`)).map((i) => ({ table: 'shopping', i })),
      ...recipes.map((i) => ({ table: 'recipe_items', i })),
    ].filter(({ i }) => i.price_from !== OWN)

    const known = new Map<string, Promise<Found | null>>()
    let changed = 0
    const work = async () => {
      for (let job = jobs.pop(); job; job = jobs.pop()) {
        const { table, i } = job
        const store = i.store ?? null
        const id = JSON.stringify([keyOf(i), i.name, i.unit, store])
        if (!known.has(id)) known.set(id, findPrice(db, keyOf(i), i.name, i.unit, store))
        const found = await known.get(id)
        // No price today is no reason to lose yesterday's.
        if (!found || (found.price === i.price && found.price_from === i.price_from)) continue
        // Unless somebody changed the product in the meantime.
        let update = db.from(table).update(found).eq('id', i.id).eq('unit', i.unit)
        update = i.price === null ? update.is('price', null) : update.eq('price', i.price)
        const { error } = await update
        if (error) throw error
        changed++
      }
    }
    const checked = jobs.length
    await Promise.all(Array.from({ length: 6 }, work))
    return Response.json({ checked, changed })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
})
