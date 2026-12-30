// Reads a photo of the papers of a car (registration certificate, insurance, inspection) with Gemini. It saves nothing; the app does, after a person has looked at it.
import { base64, fail, reply, serveMembers } from '../_shared/gemini.ts'
import { PROMPT, SCHEMA } from './prompt.ts'

// The small model answers in seconds or says it is overloaded, so it gets a second turn.
const SMALL = { name: 'gemini-3.5-flash-lite', wait: 30_000 }
const MODELS = [SMALL, { name: 'gemini-3.6-flash', wait: 60_000 }, SMALL]
const MAX_PHOTOS = 4
const MAX_BYTES = 3_500_000
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

serveMembers(async (key, form) => {
  const photos = (form?.getAll('photo') ?? []).filter((p): p is File => p instanceof File)
  if (!photos.length || photos.length > MAX_PHOTOS || photos.some((p) => !TYPES.includes(p.type) || p.size > MAX_BYTES)) return fail('photo', 400)
  const images = await Promise.all(photos.map(async (p) => ({
    inlineData: { mimeType: p.type, data: base64(new Uint8Array(await p.arrayBuffer())) },
    mediaResolution: { level: 'media_resolution_high' },
  })))
  return reply(key, [...images, { text: PROMPT }], { schema: SCHEMA, thinking: 'medium', models: MODELS })
})
