// Loads one chain's products from the Consumer Protection Commission's open data (kolkostruva.bg/opendata).
// pg_cron calls it every night with a token, once per chain to stay inside the CPU limit.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { unzipSync } from 'npm:fflate@0.8.2'
import { keyOf, tidy } from './names.ts'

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

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { chain, token } = await req.json().catch(() => ({}))
  const { data: ok } = await db.rpc('is_sync_token', { token: String(token ?? '') })
  if (!ok) return new Response('Forbidden', { status: 403 })
  if (!CHAINS[chain]) return new Response('Unknown chain', { status: 400 })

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
    const [iName, iCode, iCat, iPrice] = [col('наименование'), col('код'), col('категор'), col('дребно')]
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
      rows.set(code, { chain, code, name, title, key: keyOf(title, category), category, price: money(r[iPrice]), seen_on: day })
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
