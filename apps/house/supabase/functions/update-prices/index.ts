// Puts today's prices on the open shopping lists and in the recipes, keeps what changed and sends it to the phones that asked for it.
// pg_cron calls it every morning, after the stores are loaded.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { addChange, basicKey, bySize, findPrice, OWN, pushText, type Chain, type Found, type PriceChange, type Unit } from './rules.ts'

type Item = { id: string; household_id: string; name: string; unit: Unit; price: number | null; price_from: string | null; product_key: string | null; store?: Chain | null }
const FIELDS = 'id, household_id, name, unit, price, price_from, product_key'

// deno-lint-ignore no-explicit-any -- the client is not typed with the schema
async function signer(db: any) {
  let { data: keys } = await db.rpc('push_keys')
  if (!keys?.push_private) {
    const made = webpush.generateVAPIDKeys()
    ;({ data: keys } = await db.rpc('push_keys', { new_public: made.publicKey, new_private: made.privateKey }))
  }
  return { subject: 'https://house.dimitrov93.eu', publicKey: keys.push_public, privateKey: keys.push_private }
}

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
    const changes = new Map<string, PriceChange[]>()
    const checked = new Map<string, Set<string>>()
    for (const { i } of jobs) checked.set(i.household_id, (checked.get(i.household_id) ?? new Set()).add(keyOf(i)))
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
        if (found.price === i.price) continue
        if (!changes.has(i.household_id)) changes.set(i.household_id, [])
        addChange(changes.get(i.household_id)!, { name: i.name, unit: i.unit, old: i.price, new: found.price, from: found.price_from }, table === 'recipe_items')
      }
    }
    await Promise.all(Array.from({ length: 6 }, work))

    const { data: loads } = await db.rpc('recent_loads')
    const vapidDetails = await signer(db)
    const sent: Record<string, number> = {}
    for (const [household_id, keys] of checked) {
      const update = { household_id, checked: keys.size, changes: bySize(changes.get(household_id) ?? []), loads: loads ?? [] }
      const { error } = await db.from('price_updates').insert(update)
      if (error) throw error
      const { data: phones } = await db.from('push_subscriptions').select('endpoint, p256dh, auth').eq('household_id', household_id)
      for (const { endpoint, p256dh, auth } of phones ?? []) {
        try {
          const push = webpush.generateRequestDetails({ endpoint, keys: { p256dh, auth } }, JSON.stringify({ ...pushText(update), url: '/pazar/ceni' }), { vapidDetails, TTL: 43200 })
          const { 'Content-Length': _, ...headers } = push.headers
          const res = await fetch(push.endpoint, { method: 'POST', headers, body: push.body })
          sent[res.status] = (sent[res.status] ?? 0) + 1
          await res.body?.cancel()
          // The app was removed from this phone or the notifications were turned off.
          if (res.status === 404 || res.status === 410) await db.from('push_subscriptions').delete().eq('endpoint', endpoint)
        } catch (e) {
          // One bad phone must not stop the others.
          sent[(e as Error).message.slice(0, 60)] = 1
        }
      }
    }
    await db.from('price_updates').delete().lt('created_at', new Date(Date.now() - 60 * 864e5).toISOString())
    return Response.json({ households: checked.size, changed: [...changes.values()].flat().length, sent })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
})
