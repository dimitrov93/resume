// What the functions that ask Gemini share: who may ask, the key, the count of the calls and what the app is told when it fails.
import { createClient } from 'npm:@supabase/supabase-js@2'

const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export const answer = (body: object, status = 200) => Response.json(body, { status, headers: HEADERS })
export const fail = (code: string, status: number) => answer({ code }, status)

/** Row level security shows members only to people of the household, so a stranger gets nothing. */
async function isMember(req: Request) {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data, error } = await db.from('members').select('user_id').limit(1)
  return !error && data.length > 0
}

export function base64(bytes: Uint8Array) {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

const server = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

/** The daily limit that a refusal is about; null when it is about something else, such as the limit for a minute. */
async function dailyLimit(res: Response): Promise<number | null> {
  const problem = await res.clone().json().catch(() => null)
  const hits: { quotaId?: string; quotaValue?: string }[] = (problem?.error?.details ?? []).flatMap((d: { violations?: object[] }) => d.violations ?? [])
  const daily = hits.find((v) => /RequestsPerDay/.test(v.quotaId ?? ''))
  // Google leaves the value out when it is 0.
  return daily ? Number(daily.quotaValue ?? 0) : null
}

/** For "ai_left" in the app. A failed count must not lose the answer. */
async function count(model: string, reached: number | null = null) {
  const { error } = await server().rpc('count_ai_call', { used_model: model, reached })
  if (error) console.error('count', error.message)
}

type Question = {
  /** The shape of the answer. */
  schema: object
  thinking: 'low' | 'medium'
  /** In the order to try them; `wait` is in milliseconds. */
  models: { name: string; wait: number }[]
}
type Part = { text?: string; thought?: boolean }

/** Tries the next model when one is overloaded, used up for today or does not answer in time. */
async function ask(key: string, parts: object[], { schema, thinking, models }: Question) {
  const body = JSON.stringify({
    contents: [{ role: 'user', parts }],
    generationConfig: {
      thinkingConfig: { thinkingLevel: thinking },
      responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } },
    },
  })
  let last: Response | null = null
  let usedUp = false
  for (const { name, wait } of models) {
    try {
      last = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(wait),
      })
      const top = last.status === 429 ? await dailyLimit(last) : null
      if (last.status !== 429 || top !== null) await count(name, top)
      if (last.status < 500 && last.status !== 429) return { res: last, usedUp: false }
      if (name === models[0].name) usedUp = top !== null
      console.error(name, last.status)
    } catch (e) {
      await count(name)
      console.error(name, (e as Error).message)
    }
  }
  return { res: last ?? new Response('No answer in time', { status: 503 }), usedUp }
}

async function geminiKey(): Promise<string | null> {
  return (await server().rpc('gemini_key')).data
}

/** Asks Gemini and gives its JSON, or the answer for the app with the code of what went wrong. */
export async function read(key: string, parts: object[], question: Question) {
  try {
    const { res, usedUp } = await ask(key, parts, question)
    if (!res.ok) {
      const problem = await res.text()
      console.error('Gemini', res.status, problem.slice(0, 500))
      // The key is wrong or was removed: trying again will not help.
      if (res.status === 401 || res.status === 403 || /API_KEY_INVALID/.test(problem)) return fail('off', 503)
      if (usedUp) return fail('used', 502)
      return fail(res.status === 429 || res.status === 503 ? 'busy' : 'unread', 502)
    }
    const [first] = (await res.json()).candidates ?? []
    const text = (first?.content?.parts ?? []).filter((p: Part) => !p.thought).map((p: Part) => p.text ?? '').join('')
    if (first?.finishReason !== 'STOP' || !text) {
      console.error('no usable answer:', first?.finishReason)
      return fail('unread', 502)
    }
    return JSON.parse(text)
  } catch (e) {
    console.error(e)
    return fail('unread', 502)
  }
}

/** Asks Gemini and answers the app. */
export async function reply(key: string, parts: object[], question: Question) {
  const found = await read(key, parts, question)
  return found instanceof Response ? found : answer(found)
}

/** Runs `job` with the key and the form that was sent, only for people of the household. */
export function serveMembers(job: (key: string, form: FormData | null) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { headers: HEADERS })
    if (!(await isMember(req))) return fail('forbidden', 403)
    const key = await geminiKey()
    if (!key) return fail('off', 503)
    return job(key, await req.formData().catch(() => null))
  })
}
