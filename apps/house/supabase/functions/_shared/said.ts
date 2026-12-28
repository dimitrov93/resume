// What the functions that understand a recording or a text share.
import { base64, fail, reply } from './gemini.ts'

const MODELS = [{ name: 'gemini-3.5-flash-lite', wait: 25_000 }, { name: 'gemini-3.6-flash', wait: 45_000 }]
/** A minute of speech from the app is under 2 MB. */
const MAX_BYTES = 3_000_000
const MAX_TEXT = 2000

/** A field that is a list of names. */
export const names = (form: FormData | null, field: string, max: number) =>
  (form?.getAll(field) ?? []).filter((n): n is string => typeof n === 'string').slice(0, max).map((n) => n.replace(/\s+/g, ' ').slice(0, 60))

/** Gives Gemini the recording (`voice`) or the text (`text`) from the form together with the prompt. */
export async function replyToSaid(key: string, form: FormData | null, prompt: string, schema: object) {
  const text = form?.get('text')
  const voice = form?.get('voice')
  const question = { schema, thinking: 'low' as const, models: MODELS }
  if (voice instanceof File && voice.type === 'audio/wav' && voice.size <= MAX_BYTES)
    return reply(key, [{ text: prompt }, { inlineData: { mimeType: voice.type, data: base64(new Uint8Array(await voice.arrayBuffer())) } }], question)
  if (typeof text === 'string' && text.trim() && text.length <= MAX_TEXT) return reply(key, [{ text: prompt }, { text: `The message:\n${text}` }], question)
  return fail('empty', 400)
}
