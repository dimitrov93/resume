// Turns a one-time invite code into an account (or a new password for an existing member).
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'method' })

  const input = await req.json().catch(() => null)
  const code = String(input?.code ?? '')
  const name = String(input?.name ?? '').trim()
  const email = String(input?.email ?? '').trim().toLowerCase()
  const password = String(input?.password ?? '')
  if (!/^[a-f0-9]{48}$/.test(code)) return reply(400, { error: 'invite' })
  if (password.length < 8 || password.length > 72) return reply(400, { error: 'password' })
  if (!/^\S+@\S+\.\S+$/.test(email) || name.length < 1 || name.length > 40) return reply(400, { error: 'fields' })

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  const { data, error } = await admin.rpc('claim_invite', { hash, for_email: email })
  if (error) return reply(500, { error: 'server' })
  const invite = data?.[0]
  if (!invite) return reply(400, { error: 'invite' })

  if (invite.user_id) {
    const { error } = await admin.auth.admin.updateUserById(invite.user_id, { email, password, email_confirm: true })
    if (!error) return reply(200, { ok: true })
  } else {
    const { data: made, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
    if (!error && made.user) {
      const { error: memberError } = await admin
        .from('members')
        .insert({ user_id: made.user.id, household_id: invite.household_id, name })
      if (!memberError) return reply(200, { ok: true })
      await admin.auth.admin.deleteUser(made.user.id)
    }
  }
  await admin.rpc('release_invite', { hash, for_email: email })
  return reply(400, { error: 'account' })
})
