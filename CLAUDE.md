# Repo rules

- npm workspaces monorepo: every app lives in `apps/<name>` and is a separate Vercel project (Root Directory = its folder).
- Install only at the root; there is one `package-lock.json`.
- Apps do not import from each other.
- "Pull Request Comments" is off in Vercel (Settings > Git of the project) for both apps, because each comment is an email. Turn it off for a new project too; `github.silent` in `vercel.json` no longer works.
- App-specific rules are in `apps/<name>/CLAUDE.md`.
- This repo is public: no personal data, secrets or real household details in code, seeds, tests or screenshots.
- Before a commit: `npm run lint && npm run typecheck && npm test && npm run build`.
