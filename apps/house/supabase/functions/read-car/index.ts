// Reads a photo of the papers of a car (registration certificate, insurance, inspection) with Gemini. It saves nothing; the app does, after a person has looked at it.
import { answer, base64, fail, read, serveMembers } from '../_shared/gemini.ts'
import { agreed, punched } from './holes.ts'
import { HOLES_PROMPT, HOLES_SCHEMA, PROMPT, SCHEMA } from './prompt.ts'

// The small model answers in seconds or says it is overloaded, so it gets a second turn.
const SMALL = { name: 'gemini-3.5-flash-lite', wait: 30_000 }
const MODELS = [SMALL, { name: 'gemini-3.6-flash', wait: 60_000 }, SMALL]
const HOLES_MODELS = [SMALL, { name: 'gemini-3.6-flash', wait: 40_000 }]
/** How many times the holes are read, so that the answers can be compared. */
const COPIES = 3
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
  const paper = await read(key, [...images, { text: PROMPT }], { schema: SCHEMA, thinking: 'medium', models: MODELS })
  if (paper instanceof Response) return paper
  if (!paper.has_insurance || paper.insurance_until) return answer({ ...paper, insurance_holes: null })
  const copies = await Promise.all(Array.from({ length: COPIES }, () => read(key, [...images, { text: HOLES_PROMPT }], { schema: HOLES_SCHEMA, thinking: 'medium', models: HOLES_MODELS })))
  // Without the date the rest is still worth having; the app asks the person for it.
  return answer({ ...paper, insurance_holes: agreed(copies.filter((c) => !(c instanceof Response)).map((c) => punched(c.edges))) })
})
