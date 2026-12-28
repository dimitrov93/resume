// What every scheduled function needs: a client with full access and a check that pg_cron is the one calling.
import { createClient } from 'npm:@supabase/supabase-js@2'

// deno-lint-ignore no-explicit-any -- the client is not typed with the schema
export type Db = any
type Job = (db: Db, body: Record<string, string>) => Promise<Response>

/** Runs `job` only for requests with the token of the schedule. An error it throws becomes the answer. */
export function serve(job: Job) {
  Deno.serve(async (req) => {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    const { token, ...body } = await req.json().catch(() => ({}))
    const { data: ok } = await db.rpc('is_sync_token', { token: String(token ?? '') })
    if (!ok) return new Response('Forbidden', { status: 403 })
    try {
      return await job(db, body)
    } catch (e) {
      return Response.json({ error: (e as Error).message, ...body }, { status: 500 })
    }
  })
}

const PAGE = 1000
/** All rows of a query, page by page; Supabase gives at most 1000 at once. */
// deno-lint-ignore no-explicit-any -- rows of any table
export async function allRows(page: (from: number, to: number) => any): Promise<any[]> {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

const BATCH = 500
export async function upsertAll(db: Db, table: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + BATCH))
    if (error) throw error
  }
}
