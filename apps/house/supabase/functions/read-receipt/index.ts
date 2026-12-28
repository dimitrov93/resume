// Reads the photos of one receipt with Claude and answers with what was bought. It saves nothing; the app does, after a person has looked at it.
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { PROMPT, SCHEMA } from './prompt.ts'

const MODEL = 'claude-opus-5-6'
const MAX_PHOTOS = 4
/** Claude takes at most 10 MB for one photo in base64; the app sends them well under that. */
const MAX_BYTES = 7_000_000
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: HEADERS })
  if (!(await isMember(req))) return fail('forbidden', 403)
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  if (!apiKey) return fail('off', 503)

  const form = await req.formData().catch(() => null)
  const photos = (form?.getAll('photo') ?? []).filter((p): p is File => p instanceof File)
  if (!photos.length || photos.length > MAX_PHOTOS || photos.some((p) => !TYPES.includes(p.type) || p.size > MAX_BYTES)) return fail('photo', 400)

  const images = await Promise.all(photos.map(async (p) => ({
    type: 'image' as const,
    source: { type: 'base64' as const, media_type: p.type as 'image/jpeg', data: base64(new Uint8Array(await p.arrayBuffer())) },
  })))
  try {
    const client = new Anthropic({ apiKey, timeout: 65_000, maxRetries: 1 })
    const reply = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [...images, { type: 'text', text: PROMPT }] }],
    })
    const text = reply.content.findLast((b) => b.type === 'text')
    if (reply.stop_reason !== 'end_turn' || text?.type !== 'text') {
      console.error('no usable answer:', reply.stop_reason)
      return fail('unread', 502)
    }
    return answer(JSON.parse(text.text))
  } catch (e) {
    if (e instanceof Anthropic.APIError) {
      console.error('Claude API', e.status, e.message)
      // No credit left, or the key was removed: trying again will not help.
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError || /credit balance/i.test(e.message)) return fail('off', 503)
      return fail(e instanceof Anthropic.RateLimitError ? 'busy' : 'unread', 502)
    }
    console.error(e)
    return fail('unread', 502)
  }
})
