// Gives the technical data of a model with one engine, with Gemini. It is told only the model, never the plate or the VIN, and saves nothing.
import { fail, reply, serveMembers } from '../_shared/gemini.ts'
import { SCHEMA, promptFor } from './prompt.ts'

// The bigger model first: the small one mixes up the engines of a car.
const MODELS = [{ name: 'gemini-3.6-flash', wait: 40_000 }, { name: 'gemini-3.5-flash-lite', wait: 25_000 }]

serveMembers((key, form) => {
  const [car, engine] = ['car', 'engine'].map((k) => String(form?.get(k) ?? '').trim())
  const hp = Number(form?.get('hp'))
  if (!car || car.length > 80 || !engine || engine.length > 60 || !(hp > 0 && hp < 3000)) return Promise.resolve(fail('unread', 400))
  return reply(key, [{ text: promptFor(car, engine, hp) }], { schema: SCHEMA, thinking: 'medium', models: MODELS })
})
