# Вкъщи

Household app for two: tasks, shopping, cars, documents. Installs on the phone as a PWA.

```bash
npm run dev:house      # from the repo root, http://localhost:3001
```

- **Data:** Supabase (Postgres, Auth, Storage, Realtime). The URL and publishable key in `src/lib/supabase.ts` are public by design; override them with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to use another project.
- **Sign-in:** with Google. The OAuth web client (Google Cloud project `vkushti`) is in `src/lib/google.ts` and can be overridden with `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; the same id goes in Supabase, Auth, Google, Client IDs. No client secret is used. Only addresses in `member_invites` get in; people add each other under Дом, Хора.
- **Without an account:** "Продължи без профил" keeps everything in the browser. After signing in, the home screen offers to bring it along.
- **Password accounts:** still possible with a one-time link. `/pokana#<code>` calls the `join` edge function; the database stores only the code's SHA-256 hash.

New invite (SQL editor; `<code>` is 48 random hex characters, for example from `openssl rand -hex 24`):

```sql
insert into private.invites (code_hash, household_id)
select encode(sha256('<code>'), 'hex'), id from public.households where name = 'Вкъщи';
```

Set `user_id` as well to turn the invite into a password reset for that member.
