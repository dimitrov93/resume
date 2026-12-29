// Looks at free photos of a model with Gemini and says which ones are good for the page of the car. It saves nothing.
import { base64, fail, reply, serveMembers } from '../_shared/gemini.ts'
import { SCHEMA, promptFor } from './prompt.ts'

const MODELS = [{ name: 'gemini-3.5-flash-lite', wait: 25_000 }, { name: 'gemini-3.6-flash', wait: 30_000 }]
const MAX_PHOTOS = 16
const MAX_BYTES = 400_000
const PAINTS: Record<string, string> = { light: 'white, silver or light grey', dark: 'black or dark', red: 'red', blue: 'blue', amber: 'yellow or orange' }

serveMembers(async (key, form) => {
  const photos = (form?.getAll('photo') ?? []).filter((p): p is File => p instanceof File)
  const car = String(form?.get('car') ?? '').trim()
  const paint = PAINTS[String(form?.get('paint'))]
  if (!car || car.length > 80 || !paint || !photos.length || photos.length > MAX_PHOTOS || photos.some((p) => p.type !== 'image/jpeg' || p.size > MAX_BYTES)) return fail('photo', 400)
  const parts = await Promise.all(photos.map(async (p, i) => [
    { text: `Photo ${i + 1}:` },
    { inlineData: { mimeType: p.type, data: base64(new Uint8Array(await p.arrayBuffer())) } },
  ]))
  return reply(key, [...parts.flat(), { text: promptFor(car, paint) }], { schema: SCHEMA, thinking: 'low', models: MODELS })
})
