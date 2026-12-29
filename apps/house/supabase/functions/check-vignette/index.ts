// Asks the official check of the National Toll Administration until when the vignette of a car is, and writes it to the car.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { answer, fail } from '../_shared/gemini.ts'
import { readVignette } from './vignette.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return answer({})
  // With the rights of the person: row level security gives only the cars of their household.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { id } = await req.json().catch(() => ({}))
  const { data: car } = await db.from('cars').select('id, plate').eq('id', String(id)).maybeSingle()
  if (!car?.plate) return fail('forbidden', 403)
  try {
    const res = await fetch(`https://check.bgtoll.bg/check/vignette/plate/BG/${encodeURIComponent(car.plate)}`, { signal: AbortSignal.timeout(15_000) })
    const body = await res.json()
    const vignette = readVignette(body)
    if (!vignette) {
      // The names of the fields only: the values are about the car.
      console.error('unclear answer', res.status, Object.keys(body?.vignette ?? body ?? {}))
      return fail('unread', 502)
    }
    const { error } = await db.from('cars')
      .update({ vignette_found: vignette.found, vignette_checked_at: new Date().toISOString(), ...(vignette.found && { vignette_due: vignette.until }) })
      .eq('id', car.id).eq('plate', car.plate)
    if (error) throw error
    return answer(vignette)
  } catch (e) {
    console.error((e as Error).message)
    return fail('unread', 502)
  }
})
