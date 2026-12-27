import { createClient } from '@supabase/supabase-js'

// Both values are public by design: they ship in the browser bundle, and row level security guards the data.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://durhhtzsjvlizcnqhbxt.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_-7jzYo-G_X6s22TAkkyR9w_HB-z7iig'

const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`

export const supabase = createClient(url, key, { auth: { storageKey } })

/** True while this browser remembers a sign-in, even when it can't be checked because there is no connection. */
export const hasSavedSession = () => localStorage.getItem(storageKey) !== null
