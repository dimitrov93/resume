# Вкъщи

Household app for two: tasks, shopping, cars, documents. Installs on the phone as a PWA.

```bash
npm run dev:house      # from the repo root, http://localhost:3001
```

- **Data:** Supabase (Postgres, Auth, Storage, Realtime). The URL and publishable key in `src/lib/supabase.ts` are public by design; override them with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to use another project.
- **No login (for now):** without an account the app opens straight away and keeps everything in the browser. Signing in switches to the shared household data; local data is not copied over.
- **Accounts:** by invite only. `/pokana#<code>` calls the `join` edge function, which checks a one-time code. The database stores only its SHA-256 hash.

New invite (SQL editor; `<code>` is 48 random hex characters, for example from `openssl rand -hex 24`):

```sql
insert into private.invites (code_hash, household_id)
select encode(sha256('<code>'), 'hex'), id from public.households where name = 'Вкъщи';
```

Set `user_id` as well to turn the invite into a password reset for that member.
