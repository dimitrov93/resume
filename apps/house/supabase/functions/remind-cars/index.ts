// Says when the insurance, the inspection or the vignette of a car is about to run out. pg_cron calls it at 9 on the days when there is something to say.
import { askVignette } from '../check-vignette/vignette.ts'
import { serve } from '../_shared/job.ts'
import { pusher, type Phone } from '../_shared/push.ts'
import { reminderText, type Reminder } from './text.ts'

serve(async (db) => {
  const { data, error } = await db.rpc('car_reminders')
  if (error) throw error
  const { send, sent } = await pusher(db)
  let renewed = 0
  for (const { phones, ...reminder } of data as (Reminder & { phones: Phone[] })[]) {
    if (reminder.what === 'vignette' && reminder.plate) {
      // When the check does not answer, one reminder too many is better than one missed.
      const now = await askVignette(reminder.plate).catch(() => null)
      if (now?.found && now.until > reminder.due) {
        const { error: failed } = await db.rpc('save_vignette', { car: reminder.id, until: now.until })
        if (failed) console.error('save_vignette', failed.message)
        renewed++
        continue
      }
    }
    await Promise.all(phones.map((phone) => send(phone, reminderText(reminder), { TTL: 43200 })))
  }
  return Response.json({ reminders: data.length - renewed, renewed, sent })
})
