# dimitrov93.eu apps

One repo, one folder per app. Each app is its own Vercel project with its own Root Directory, so apps deploy and break independently.

| App | Folder | Live | Stack |
|---|---|---|---|
| Portfolio | [`apps/portfolio`](apps/portfolio) | https://www.dimitrov93.eu | React, Vite, Tailwind |
| House | [`apps/house`](apps/house) | https://house.dimitrov93.eu | Next.js, Supabase, Tailwind |

```bash
npm install                # once, at the root
npm run dev:portfolio      # http://localhost:3000
npm run dev:house          # http://localhost:3001
npm run lint && npm run typecheck && npm test && npm run build
```

## Adding an app

1. Create `apps/<name>` with a `package.json` whose `name` is unique and which has `dev`, `build`, `lint` and `typecheck` scripts.
2. Run `npm install` at the root.
3. In Vercel, import this repo as a new project, set Root Directory to `apps/<name>` and add the domain `<name>.dimitrov93.eu`.
