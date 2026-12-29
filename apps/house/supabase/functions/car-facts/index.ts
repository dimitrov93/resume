// Gives the technical data of a model with one engine, with Gemini. It is told only the model, never the plate or the VIN, and saves nothing.
import { fail, reply, serveMembers } from '../_shared/gemini.ts'
import { SCHEMA, promptFor } from './prompt.ts'

// The bigger model often needs more than 40 seconds; the small one is only overloaded at times, so it gets a second turn.
const SMALL = { name: 'gemini-3.5-flash-lite', wait: 25_000 }
const MODELS = [SMALL, { name: 'gemini-3.6-flash', wait: 45_000 }, SMALL]

serveMembers((key, form) => {
  const [car, engine] = ['car', 'engine'].map((k) => String(form?.get(k) ?? '').trim())
  const hp = Number(form?.get('hp'))
  if (!car || car.length > 80 || !engine || engine.length > 60 || !(hp > 0 && hp < 3000)) return Promise.resolve(fail('unread', 400))
  return reply(key, [{ text: promptFor(car, engine, hp) }], { schema: SCHEMA, thinking: 'low', models: MODELS })
})
