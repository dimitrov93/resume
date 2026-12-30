import { createClient } from '@supabase/supabase-js'
import { HOME_HEADER, openHome } from './home'

// Both values are public by design: they ship in the browser bundle, and row level security guards the data.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://durhhtzsjvlizcnqhbxt.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_-7jzYo-G_X6s22TAkkyR9w_HB-z7iig'

const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`

/** Every request for data says which household it is for, unless it already does. Files have the household in their path. */
const withHome: typeof fetch = (input, init) => {
  const to = input instanceof Request ? input.url : String(input)
  const home = openHome()
  if (!home || !/\/(rest|functions)\/v1\//.test(to)) return fetch(input, init)
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
  if (!headers.has(HOME_HEADER)) headers.set(HOME_HEADER, home)
  return fetch(input, { ...init, headers })
}

export const supabase = createClient(url, key, { auth: { storageKey }, global: { fetch: withHome } })

/** True while this browser remembers a sign-in, even when it can't be checked because there is no connection. */
export const hasSavedSession = () => localStorage.getItem(storageKey) !== null
