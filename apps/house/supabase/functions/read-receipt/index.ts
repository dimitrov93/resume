// Reads the photos of one receipt with Gemini and answers with what was bought. It saves nothing; the app does, after a person has looked at it.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { PROMPT, SCHEMA } from './prompt.ts'

const MODEL = 'gemini-3.8-flash'
const MAX_PHOTOS = 4
/** Gemini takes at most 20 MB for the whole request in base64; the app sends photos well under this. */
const MAX_BYTES = 3_500_000
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const answer = (body: object, status = 200) => Response.json(body, { status, headers: HEADERS })
const fail = (code: string, status: number) => answer({ code }, status)

/** Row level security shows members only to people of the household, so a stranger gets nothing. */
async function isMember(req: Request) {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data, error } = await db.from('members').select('user_id').limit(1)
  return !error && data.length > 0
}

function base64(bytes: Uint8Array) {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

type Part = { text?: string; thought?: boolean }

/** Asks once more when Google is overloaded. */
async function ask(key: string, parts: object[]) {
  const send = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        thinkingConfig: { thinkingLevel: 'low' },
        responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: SCHEMA } },
      },
    }),
    signal: AbortSignal.timeout(60_000),
  })
  const first = await send()
  if (first.status < 500) return first
  await first.body?.cancel()
  await new Promise((done) => setTimeout(done, 1500))
  return send()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: HEADERS })
  if (!(await isMember(req))) return fail('forbidden', 403)
  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) return fail('off', 503)

  const form = await req.formData().catch(() => null)
  const photos = (form?.getAll('photo') ?? []).filter((p): p is File => p instanceof File)
  if (!photos.length || photos.length > MAX_PHOTOS || photos.some((p) => !TYPES.includes(p.type) || p.size > MAX_BYTES)) return fail('photo', 400)

  const images = await Promise.all(photos.map(async (p) => ({
    inlineData: { mimeType: p.type, data: base64(new Uint8Array(await p.arrayBuffer())) },
    mediaResolution: { level: 'media_resolution_high' },
  })))
  try {
    const res = await ask(apiKey, [...images, { text: PROMPT }])
    if (!res.ok) {
      const problem = await res.text()
      console.error('Gemini', res.status, problem.slice(0, 500))
      // The key is wrong or was removed: trying again will not help.
      if (res.status === 401 || res.status === 403 || /API_KEY_INVALID/.test(problem)) return fail('off', 503)
      return fail(res.status === 429 || res.status === 503 ? 'busy' : 'unread', 502)
    }
    const [reply] = (await res.json()).candidates ?? []
    const text = (reply?.content?.parts ?? []).filter((p: Part) => !p.thought).map((p: Part) => p.text ?? '').join('')
    if (reply?.finishReason !== 'STOP' || !text) {
      console.error('no usable answer:', reply?.finishReason)
      return fail('unread', 502)
    }
    return answer(JSON.parse(text))
  } catch (e) {
    console.error(e)
    return fail('unread', 502)
  }
})
