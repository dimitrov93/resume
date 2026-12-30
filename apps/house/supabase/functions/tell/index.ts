// Sends one notification to some phones; `private.tell` in the database calls it about invitations.
import { serve } from '../_shared/job.ts'
import { pusher, type Phone, type Push } from '../_shared/push.ts'

serve(async (db, body) => {
  const { phones, push } = body as unknown as { phones: Phone[]; push: Push }
  const { send, sent } = await pusher(db)
  await Promise.all(phones.map((phone) => send(phone, push, { TTL: 86400, urgency: 'high' })))
  return Response.json({ sent })
})
