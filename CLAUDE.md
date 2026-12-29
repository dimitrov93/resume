# Repo rules

- npm workspaces monorepo: every app lives in `apps/<name>` and is a separate Vercel project (Root Directory = its folder).
- Install only at the root; there is one `package-lock.json`.
- Apps do not import from each other.
- Every `apps/<name>/vercel.json` has `"github": { "silent": true }`: without it Vercel comments on every pull request, and each comment is an email.
- App-specific rules are in `apps/<name>/CLAUDE.md`.
- This repo is public: no personal data, secrets or real household details in code, seeds, tests or screenshots.
- Before a commit: `npm run lint && npm run typecheck && npm test && npm run build`.
