# Вкъщи

Household app for two: tasks, shopping, cars, documents. Installs on the phone as a PWA.

```bash
npm run dev:house      # from the repo root, http://localhost:3001
```

- **Data:** Supabase (Postgres, Auth, Storage, Realtime). The URL and publishable key in `src/lib/supabase.ts` are public by design; override them with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to use another project.
- **Sign-in:** with Google. The OAuth web client (Google Cloud project `vkushti`) is in `src/lib/google.ts` and can be overridden with `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; the same id goes in Supabase, Auth, Google, Client IDs. No client secret is used. Only addresses in `member_invites` get in; people add each other under Профил, Хора.
- Google is the only sign-in. Data that older versions kept in the browser is offered for transfer after signing in.
