// Says what is ahead for the children: time to leave, a doctor, a medicine, a vaccine. pg_cron calls it only when there is something to say.
import { serve } from '../_shared/job.ts'
import { pusher, type Phone } from '../_shared/push.ts'
import { kidReminderText, type KidReminder } from './text.ts'

serve(async (db) => {
  const { send, sent } = await pusher(db)
  const { data, error } = await db.rpc('take_kid_reminders')
  if (error) throw error
  const reminders = data as (KidReminder & { phones: Phone[] })[]
  await Promise.all(reminders.flatMap(({ phones, ...reminder }) => phones.map((phone) => send(phone, kidReminderText(reminder), { TTL: 7200, urgency: 'high' }))))
  return Response.json({ reminders: reminders.length, sent })
})
