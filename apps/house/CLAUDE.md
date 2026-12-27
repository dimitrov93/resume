# House app rules

- Next.js App Router, client-rendered. All data goes through `src/lib/store.tsx`, which loads it, listens for realtime changes and does the writes.
- Sign-in is with Google (ID token, no client secret): `src/lib/google.ts`, `src/app/auth/google/route.ts`. Who gets in is the `member_invites` table.
- "Продължи без профил" uses `src/lib/local.ts` (localStorage, files in IndexedDB). Both modes share one `Actions` interface, so a new action needs both. Never open the database to the `anon` role instead.
- Supabase row level security is the only access control. A new table needs `household_id`, a policy and a line in the realtime publication; see `supabase/migrations`.
- The service role key is used only inside the `join` edge function.
- UI copy is Bulgarian, short and informal. Phone first: 44px touch targets, sheets from the bottom, safe-area insets.
- Colors are tokens in `src/app/globals.css`. Text contrast stays at 4.5:1 or better.
- Dates are `YYYY-MM-DD` strings; use the helpers in `src/lib/dates.ts`, not `new Date(iso)`.
