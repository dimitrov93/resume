// Turns a spoken or written wish ("два литра мляко от Lidl") into products with Gemini. The app finds them in the stores and saves them.
import { base64, fail, reply, serveMembers } from '../_shared/gemini.ts'
import { SCHEMA, promptFor } from './prompt.ts'

const MODELS = [{ name: 'gemini-3.5-flash-lite', wait: 25_000 }, { name: 'gemini-3.6-flash', wait: 45_000 }]
/** A minute of speech from the app is under 2 MB. */
const MAX_BYTES = 3_000_000
const MAX_TEXT = 2000

/** A field that is a list of names. */
const names = (form: FormData | null, field: string, max: number) =>
  (form?.getAll(field) ?? []).filter((n): n is string => typeof n === 'string').slice(0, max).map((n) => n.replace(/\s+/g, ' ').slice(0, 60))

serveMembers(async (key, form) => {
  const text = form?.get('text')
  const voice = form?.get('voice')
  const prompt = { text: promptFor(names(form, 'plain', 600), names(form, 'list', 50)) }
  const question = { schema: SCHEMA, thinking: 'low' as const, models: MODELS }
  if (voice instanceof File && voice.type === 'audio/wav' && voice.size <= MAX_BYTES)
    return reply(key, [prompt, { inlineData: { mimeType: voice.type, data: base64(new Uint8Array(await voice.arrayBuffer())) } }], question)
  if (typeof text === 'string' && text.trim() && text.length <= MAX_TEXT) return reply(key, [prompt, { text: `The message:\n${text}` }], question)
  return fail('empty', 400)
})
