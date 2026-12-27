import { supabase } from './supabase'

/** Public identifier of the Google OAuth client; there is no secret in this flow. */
export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '277414414416-b207vedkv7ese5ivgk4e0sh3krtuuodp.apps.googleusercontent.com'

const NONCE = 'house-google-nonce'
type GoogleId = {
  initialize: (options: Record<string, unknown>) => void
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.google) return resolve()
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Google did not load'))
    document.head.append(script)
  })
}

/** Google gets only the hash of the nonce; Supabase compares it with the original, so a stolen token is useless. */
export async function showGoogleButton(parent: HTMLElement) {
  await loadScript()
  const nonce = crypto.randomUUID() + crypto.randomUUID()
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))
  localStorage.setItem(NONCE, nonce)
  const { id } = window.google!.accounts
  id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    ux_mode: 'redirect',
    login_uri: `${window.location.origin}/auth/google`,
    nonce: [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join(''),
  })
  parent.replaceChildren()
  id.renderButton(parent, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', locale: 'bg', width: 300 })
}

/** Finishes a sign-in that came back from Google. Returns an error message, or null when it worked. */
export async function finishGoogle(token: string): Promise<string | null> {
  const nonce = localStorage.getItem(NONCE) ?? undefined
  localStorage.removeItem(NONCE)
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce })
  if (!error) return null
  // The database refuses to create an account for an address that is not invited.
  return error.status === 500 || /database error/i.test(error.message)
    ? 'Този Gmail не е поканен. Помоли другия вкъщи да го добави от „Дом“.'
    : 'Влизането с Google не стана. Опитай пак.'
}
