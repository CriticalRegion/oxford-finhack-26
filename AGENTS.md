<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Frontline team notes

- The build brief is `MASTER_PROMPT.md`; the plan is `.hackathon/PLAN.md`. Read both before writing code.
- Shared types live in `contracts/` (import as `@contracts/types`). They are frozen: additive changes only, through @abhi.
- `cacheComponents` is off in `next.config.ts`. Every route handler and live page exports `dynamic = "force-dynamic"`.
- In route handlers and pages, `params` is a Promise: `const { id } = await params`.
- `npm run check` (typecheck, tests, build) must pass before any push to `main`. `npm run smoke` needs a running app.
- Mark every hardcode, seed and mock with a `FAKE:` comment.
