import type { NextRequest } from 'next/server'

/**
 * Google posts the signed-in person's ID token here (redirect mode, which also works in an installed iPhone app).
 * The token goes on to the sign-in page after "#", so it stays out of server logs. Supabase verifies it there.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData()
  const credential = form.get('credential')
  const csrf = request.cookies.get('g_csrf_token')?.value
  const ok = typeof credential === 'string' && !!csrf && csrf === form.get('g_csrf_token')
  return new Response(null, {
    status: 303,
    headers: { Location: ok ? `/vlez#google=${encodeURIComponent(credential)}` : '/vlez#error', 'Cache-Control': 'no-store' },
  })
}
