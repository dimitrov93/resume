// Says what the pets need today, and a week before what needs an appointment. pg_cron calls it at 9 on the days when there is something to say.
import { serve } from '../_shared/job.ts'
import { pusher, type Phone } from '../_shared/push.ts'
import { petReminderText, type PetReminder } from './text.ts'

serve(async (db) => {
  const { data, error } = await db.rpc('pet_reminders')
  if (error) throw error
  const { send, sent } = await pusher(db)
  for (const { phones, ...reminder } of data as (PetReminder & { phones: Phone[] })[])
    await Promise.all(phones.map((phone) => send(phone, petReminderText(reminder), { TTL: 43200 })))
  return Response.json({ reminders: data.length, sent })
})
