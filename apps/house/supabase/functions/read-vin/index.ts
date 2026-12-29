// Says which car a VIN belongs to and with which engines it was sold, with Gemini. It gets only the beginning of the VIN and saves nothing.
import { fail, reply, serveMembers } from '../_shared/gemini.ts'
import { SCHEMA, promptFor } from './prompt.ts'

const SMALL = { name: 'gemini-3.5-flash-lite', wait: 25_000 }
const BIG = { name: 'gemini-3.6-flash', wait: 25_000 }

serveMembers((key, form) => {
  const start = String(form?.get('start') ?? '')
  const year = Number(form?.get('year')) || null
  const car = String(form?.get('car') ?? '')
  if (!/^[A-HJ-NPR-Z0-9]{11}$/.test(start) || !/^[\w .-]{0,40}$/.test(car) || (year && (year < 1980 || year > 2100))) return Promise.resolve(fail('unread', 400))
  // The small model lists the engines of a known car well, but it guesses which car a code means.
  const how = car ? { thinking: 'low' as const, models: [SMALL, BIG] } : { thinking: 'medium' as const, models: [BIG, SMALL] }
  return reply(key, [{ text: promptFor(start, year, car) }], { schema: SCHEMA, ...how })
})
