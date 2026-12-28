// Sends notifications to the phones that asked for them (`push_subscriptions`).
import webpush from 'npm:web-push@3.6.7'
import type { Db } from './job.ts'

export type Phone = { endpoint: string; p256dh: string; auth: string }
/** `tag`: a newer notification with the same one takes the place of the older. */
export type Push = { title: string; body?: string; url: string; tag: string }
type Options = { /** For how many seconds to keep trying a phone that is off. */ TTL: number; urgency?: 'normal' | 'high' }

async function signer(db: Db) {
  let { data: keys } = await db.rpc('push_keys')
  if (!keys?.push_private) {
    const made = webpush.generateVAPIDKeys()
    ;({ data: keys } = await db.rpc('push_keys', { new_public: made.publicKey, new_private: made.privateKey }))
  }
  return { subject: 'https://house.dimitrov93.eu', publicKey: keys.push_public, privateKey: keys.push_private }
}

/** `sent` counts the answers of the push services by status. */
export async function pusher(db: Db) {
  const vapidDetails = await signer(db)
  const sent: Record<string, number> = {}
  const count = (answer: string | number) => (sent[answer] = (sent[answer] ?? 0) + 1)
  const send = async ({ endpoint, p256dh, auth }: Phone, push: Push, options: Options) => {
    try {
      const request = webpush.generateRequestDetails({ endpoint, keys: { p256dh, auth } }, JSON.stringify(push), { vapidDetails, ...options })
      const { 'Content-Length': _, ...headers } = request.headers
      const res = await fetch(request.endpoint, { method: 'POST', headers, body: request.body })
      count(res.status)
      await res.body?.cancel()
      // The app was removed from this phone or the notifications were turned off.
      if (res.status === 404 || res.status === 410) await db.from('push_subscriptions').delete().eq('endpoint', endpoint)
    } catch (e) {
      // One bad phone must not stop the others.
      count((e as Error).message.slice(0, 60))
    }
  }
  return { send, sent }
}
