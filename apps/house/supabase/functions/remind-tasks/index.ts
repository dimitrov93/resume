// Sends the reminders of the tasks whose hour has come. pg_cron calls it only in the minutes when there are such.
import { serve } from '../_shared/job.ts'
import { pusher, type Phone } from '../_shared/push.ts'

type Reminder = { id: string; title: string; note: string; phones: Phone[] }

serve(async (db) => {
  const { send, sent } = await pusher(db)
  const { data, error } = await db.rpc('take_reminders')
  if (error) throw error
  const reminders: Reminder[] = data
  await Promise.all(
    reminders.flatMap(({ id, title, note, phones }) =>
      phones.map((phone) => send(phone, { title, body: note || 'Напомняне за задача', url: `/zadachi?task=${id}`, tag: `task-${id}` }, { TTL: 14400, urgency: 'high' })),
    ),
  )
  return Response.json({ reminders: reminders.length, sent })
})
