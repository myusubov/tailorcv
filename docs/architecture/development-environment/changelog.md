# Development Environment Changelog

> Chronological implementation and documentation history for the development environment. Add new entries at the top.

---

## 2026-12-27

### Node 24 and a Frontend-Only Vercel Install

- **Decision:** The repository moves to Node 24, and Vercel installs only the frontend workspaces ([ADR 0001](adr/0001-install-only-frontend-workspaces-on-vercel.md)).
- **Problem:** Vercel's project setting said 24.x while `engines` said 22.x, Node 22 reaches end of life in April 2027, and a cached Vercel build spent 69 seconds installing packages.
- **Solution:**
  1. **Node major — `package.json`, `.nvmrc`, `.github/workflows/ci.yml`, `Dockerfile`, `apps/frontend/Dockerfile`, the three `@types/node` declarations**: All move to 24.
  2. **Install — `vercel.json`**: `npm install` is limited to `frontend`, `shared` and the root, without audit and funding output.
  3. **Undeclared package — `apps/frontend/lib/utils/utils.ts`**: `isClerkAPIResponseError` comes from `@clerk/nextjs/errors`. The old `@clerk/shared` import resolved to the backend's copy and failed the first uncached build.
- **Outcome:** CI passed on Node 24 with lint, tests and build, and Vercel built. The Docker images were not built and the backend was not run on Node 24.

## 2026-11-20

### Local Worker, Redis and Bull Board for Resume Generation

- **Decision:** `npm run dev:backend` starts the generation worker beside the API, and Bull Board is available only in development.
- **Problem:** Analyze now queues a job, so a local run with no worker leaves every new resume in `GENERATING`, and Redis must be reachable for Analyze to queue.
- **Solution:**
  1. **Scripts — `package.json`, `apps/backend/package.json`**: `dev:backend` runs the shared watcher, the API and `dev:worker` (`tsx watch --include .env src/worker-runner.ts`) together.
  2. **Dashboard — `apps/backend/src/server.ts`, `apps/backend/src/lib/queue-board.ts`**: Bull Board is mounted at `/admin/queues` only when `NODE_ENV` is `development`; it has no login.
  3. **Environment — `apps/backend/src/config/env.ts`**: `REDIS_URL` (already required for the GitHub state) is also the queue connection, and `GEMINI_API_KEY` is required.
- **Outcome:** Checked by hand on this machine with Redis in a Docker container on port 6380; a worker started with an unreachable database host hung without logging an error and BullMQ handed its job to a normal worker. The cause of that hang was not found. A Docker or CI run was not executed, and the worker has no production start script documented here.

## 2026-10-27

### Prisma CLI on the Direct Neon Connection

- **Decision:** The Prisma CLI connects through `DATABASE_URL_UNPOOLED` and sets no shadow database URL. The running app keeps the pooled `DATABASE_URL`.
- **Problem:** `prisma.config.ts` pointed the CLI at the pooled URL and set `shadowDatabaseUrl` to a URL for the same `neondb` database as `DATABASE_URL`. A `migrate dev` run on a database with no recorded migration history reported drift and offered a reset, and a later reset timed out with P1002 because a pooled session still held Prisma's advisory lock.
- **Solution:**
  1. **CLI connection — `apps/backend/prisma.config.ts`**: `datasource.url` reads `DATABASE_URL_UNPOOLED` (Neon's direct host, the pooled host without `-pooler`); `shadowDatabaseUrl` is removed so Prisma manages a temporary shadow database.
  2. **Env validation — `apps/backend/src/config/env.ts`**: Drops the required `SHADOW_DATABASE_URL`, which nothing reads.
  3. **Build and CI placeholders — `Dockerfile`, `.github/workflows/ci.yml`**: The placeholder `SHADOW_DATABASE_URL` is replaced by a placeholder `DATABASE_URL_UNPOOLED`, and the unused `DIRECT_URL` is removed from CI.
  4. **History baseline — `apps/backend/prisma/migrations/`**: The development database had no `_prisma_migrations` table, so the three existing migrations were recorded with `prisma migrate resolve --applied`. The database held no data worth keeping and was then reset with `prisma migrate reset --force`.
  5. **Schema migration — `20261027080341_drop_chat_and_user_billing`**: Drops `chat_conversations`, `chat_messages`, the `Plan` enum, and the `plan`, `creditsUsed`, `creditsLimit` and `stripeCustomerId` columns of `users`, after the AI chat source was removed. No architecture domain documents that chat code or the Prisma schema.
  6. **Production secrets — Fly app `tailorcv` (external state)**: `GITHUB_APP_CALLBACK_URL` was added and the stale `SHADOW_DATABASE_URL` removed; release v56 deployed.
- **Outcome:** `prisma migrate status` reports the local database up to date with four migrations. Not verified: the Docker build and a CI run, whether the Docker and CI placeholders are required, and whether the production database is the same Neon database as the one migrated here. Why `migrate dev` first reported drift against a database whose tables matched the migrations was not determined.

## 2026-08-13

### Disable Unreliable Cross-Session Turbopack Development Cache

- **Problem:** Repeated development sessions restored stale authentication CSS and failed to load the browser HMR client chunk. Turbopack continued compiling source changes, but the open page did not receive them until the development server was fully stopped and restarted.
- **Root cause:** `apps/frontend/next.config.ts` explicitly enabled the experimental `turbopackFileSystemCacheForDev` configuration flag, allowing compiler artifacts in `.next` to be restored across `next dev` sessions. This workspace reproduced the filesystem cache's documented stability risk despite the Next.js 16.3 upgrade.
- **Solution:** Set `turbopackFileSystemCacheForDev` to `false`. Turbopack and its normal in-memory Fast Refresh behavior remain enabled; only compiler persistence across server restarts is disabled.
- **Tradeoff:** Subsequent development-server starts may perform more compilation work, but source and CSS correctness take priority over faster warm startup.

## 2026-08-12

### Next.js 16.3 Development Runtime

- **Problem:** A Next.js 16.2.12 development session rebuilt authentication CSS from an invalid restored Turbopack result, serving a removed login scale transition while omitting the newly added register illustration animation.
- **Solution:**
  1. **Framework update — `apps/frontend/package.json` + `package-lock.json`**: Upgrades Next.js to 16.3.0, which includes fixes for restored module-factory incremental builds, filesystem watching, persistence failure handling, and development asset cache busting.
  2. **Built-in recovery — Next.js 16.3 DevTools**: Makes the framework-provided bundler-cache reset and compilation diagnostics available when a development cache becomes invalid instead of introducing a repository-specific cache-deletion startup script.
- **Outcome:** The repository retains Next.js filesystem caching and normal development startup while moving to the framework release that improves cache correctness and provides its supported stale-output recovery path.

## 2026-08-11

### Self-Contained Backend Production Build

- **Decision:** Make the backend build generate and package its Prisma runtime so `npm run build` followed by `npm start` uses the same artifact locally and in Docker.
- **Problem:** TypeScript emitted imports targeting `dist/prisma/generated/client`, but the local backend build did not copy that generated JavaScript. Docker repaired the artifact with an extra copy step, leaving local production startup broken.
- **Solution:**
  1. **Backend build ownership — `apps/backend/package.json`**: Runs Prisma generation before TypeScript compilation and packages the Prisma runtime afterward.
  2. **Deterministic artifact assembly — `apps/backend/scripts/copy-prisma-runtime.mjs`**: Replaces `dist/prisma` with the current schema, migrations, and generated client after compilation.
  3. **Shared local/container contract — `Dockerfile`**: Removes the container-only Prisma copy and consumes the self-contained backend `dist` output.
- **Outcome:** A clean production-like workflow requires only `npm run build` followed by `npm start`; local and Docker startup resolve the same compiled Prisma path.

## 2026-08-04

### Repository-Wide Node 22 Runtime

- **Decision:** Use Node 22 consistently across local development, workspace types, CI, Docker, and Vercel's package-engine selection.
- **Problem:** HeroUI 3.2.3 requires Node 22 while the repository still declared Node 20 across tooling and container boundaries, which could make installs and builds depend on the environment used.
- **Solution:**
  1. **Local and deployment contract — `package.json` and `.nvmrc`**: Declares Node `22.x` for package-manager/deployment selection and provides a local version-manager default.
  2. **Workspace type alignment — root, frontend, and backend `package.json` files**: Moves every direct `@types/node` declaration to the Node 22 line.
  3. **Automation and containers — `.github/workflows/ci.yml`, `Dockerfile`, and `apps/frontend/Dockerfile`**: Uses Node 22 for CI plus backend and frontend images.
  4. **Project convention — `CLAUDE.md`**: Updates the documented runtime and supported HeroUI release.
- **Outcome:** Repository-owned environments now share one Node major suitable for HeroUI 3.2.3; command, Docker, and deployment verification remain pending authorization.

## 2026-07-31

### Explicit Next.js LAN Development Origin

- **Problem:** Opening the WSL2-hosted frontend through the Windows host LAN address required Next.js to recognize that development origin, while no architecture domain documented the repository-owned part of the network path.
- **Solution:**
  1. **Narrow app allowlist — `apps/frontend/next.config.ts`**: Added `192.168.1.65` to `allowedDevOrigins` for the Windows host address used by the current local network.
  2. **Environment ownership — `docs/architecture/development-environment/README.md`**: Separates the Next.js allowlist from external WSL2 networking and Windows firewall responsibilities and records that the private address can become stale.
  3. **Architecture routing — `docs/architecture/README.md`**: Registers the development-environment domain for future local-access changes.
- **Outcome:** The repository now records both the current Next.js LAN-origin configuration and the boundaries that still require host-side setup and endpoint verification.
