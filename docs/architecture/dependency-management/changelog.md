# Dependency Management Changelog

> Chronological implementation history for Dependency Management. Add new entries at the top.

---

## 2026-12-29

### `react-timeago` Added to the Frontend

- **Problem:** A time such as "Edited 1 minute ago" did not move while the page was open (see the [UI changelog](../ui/changelog.md)).
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`, `package-lock.json`**: Adds `react-timeago` `^8.3.0`.
- **Outcome:** No install audit was run.

## 2026-12-27

### Clerk Next.js SDK Upgraded to 7.15.3

- **Problem:** The installed version had no `HandleSSOCallback`, which the SSO callback now uses (see the [SSO changelog](../auth/sso/changelog.md)).
- **Solution:**
  1. **Frontend — `apps/frontend/package.json`, `package-lock.json`**: `@clerk/nextjs` goes from `^7.7.5` to `^7.15.3`.
- **Outcome:** Google and Apple login were checked by hand on the new version. The backend Clerk packages did not change. No install audit was run.

## 2026-12-25

### Unused Frontend Packages Removed

- **Problem:** Nothing imported `react-dropzone`, `@internationalized/date` or `@react-pdf/renderer` after the old onboarding screens and the unused PDF template were deleted (see the [onboarding changelog](../onboarding/changelog.md)).
- **Solution:**
  1. **Frontend — `apps/frontend/package.json`, `package-lock.json`**: All three are uninstalled.
- **Outcome:** Other packages still install `@internationalized/date` for themselves. PDF export will need a PDF package again. No install audit was run.

### Tailwind Lint Plugin

- **Decision:** Declare `eslint-plugin-better-tailwindcss` in the frontend workspace next to `eslint-config-next`, although the root `eslint.config.mjs` imports both.
- **Problem:** ESLint had no rule that replaces arbitrary Tailwind values with built-in classes (see the [UI changelog](../ui/changelog.md)).
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: Adds `eslint-plugin-better-tailwindcss` `^4.12.0` to `devDependencies`.
  2. **Reproducible resolution — `package-lock.json`**: Records the plugin and its dependencies.
- **Outcome:** `npm run lint` loads the plugin for frontend files. Tailwind stays at its installed version. No install audit or `npm ls` result is recorded.

## 2026-12-23

### Three.js for the Landing Page Scenes

- **Decision:** Declare Three.js in the frontend workspace, which is the only workspace that imports it.
- **Problem:** The redesigned landing page has two 3D scenes, and no declared package draws them (see the [UI changelog](../ui/changelog.md)).
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: Adds `three` `^0.187.0` to `dependencies` and `@types/three` `^0.187.0` to `devDependencies`.
  2. **Reproducible resolution — `package-lock.json`**: Records both packages and the development-only dependencies of `@types/three`.
- **Outcome:** Landing source imports Three.js from a workspace that declares it. The scenes load it with a dynamic `import()`, so it stays out of the initial bundle. No install audit or `npm ls` result is recorded.

## 2026-12-09

### Remove the Unused SSE Client Dependency

- **Decision:** Remove `@microsoft/fetch-event-source` from the frontend workspace, which was its only declarer.
- **Problem:** The package was imported only by `apps/frontend/lib/hooks/use-stream.ts`, a streaming hook left from the removed AI chat, and that hook was deleted (see the [onboarding changelog](../onboarding/changelog.md)).
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: removes `@microsoft/fetch-event-source` `^2.0.1`.
  2. **Reproducible resolution — `package-lock.json`**: removes the workspace entry and the `node_modules/@microsoft/fetch-event-source` package.
- **Outcome:** No source file imports the package. No install, `npm ls`, lint or typecheck result is recorded.

## 2026-12-01

### GSAP for Landing Page Motion

- **Decision:** Declare GSAP in the frontend workspace, which is the only workspace that imports it.
- **Problem:** The rebuilt landing page needs a pinned, scroll-scrubbed scene, masked headline lines and drawn SVG paths (see the UI changelog). `motion` and `framer-motion` were already declared but do not include those.
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: Adds `gsap` `^3.15.1` and `@gsap/react` `^2.1.2`. ScrollTrigger, SplitText and DrawSVGPlugin ship inside `gsap`.
  2. **Reproducible resolution — `package-lock.json`**: Records only the two added packages.
- **Outcome:** Landing source imports GSAP from a workspace that declares it. The frontend now declares three animation libraries (`gsap`, `motion`, `framer-motion`); no consolidation is decided. No install audit, `npm ls`, lint or typecheck result is recorded.

## 2026-11-20

### Queue and Gemini Packages for Resume Generation

- **Decision:** Declare the queue, queue-dashboard and Gemini client packages in the backend workspace that imports them.
- **Problem:** Resume generation needs a job queue on Redis, a development view of the jobs and a Gemini client; see the onboarding [ADR 0003](../onboarding/adr/0003-generate-resume-content-in-a-queue-worker.md).
- **Solution:**
  1. **Backend ownership — `apps/backend/package.json`**: Adds `bullmq` `^6.7.3`, `@google/genai` `^3.3.0`, `@bull-board/api` `^9.13.1` and `@bull-board/express` `^9.13.1`, and a `dev:worker` script. `ioredis` was already declared.
  2. **Root script — `package.json`**: `dev:backend` also starts `dev:worker`.
  3. **Reproducible resolution — `package-lock.json`**: Records the added packages and their transitive dependencies.
  4. **Environment — `apps/backend/src/config/env.ts`**: `GEMINI_API_KEY` is required; the OpenAI variables (`OPENAI_API_KEY`, `OPENAI_ONBOARDING_SYSTEM_PROMPT`) were removed. `apps/backend/src/lib/openai.ts` was deleted; the `openai` package is still declared in both `dependencies` and `devDependencies` of `apps/backend/package.json`.
- **Outcome:** Backend source imports packages the backend workspace declares. No install audit, `npm ls`, lint or typecheck result is recorded for these additions. Whether to remove the now unused `openai` declarations is not decided.

## 2026-10-23

### Octokit Packages for Backend GitHub Access

- **Decision:** Declare the Octokit client packages in the backend workspace that imports them, as individual packages and not the `octokit` umbrella.
- **Problem:** Backend GitHub requests used raw `fetch`; moving them to Octokit (see the GitHub analysis pipeline changelog) needs a client, pagination, retry, throttling and the `RequestError` type.
- **Solution:**
  1. **Backend ownership — `apps/backend/package.json`**: Adds `@octokit/core` `^7.0.8`, `@octokit/plugin-paginate-rest` `^14.0.0`, `@octokit/plugin-rest-endpoint-methods` `^17.0.0`, `@octokit/plugin-retry` `^8.1.1`, `@octokit/plugin-throttling` `^11.0.5` and `@octokit/request-error` `^7.1.2`.
  2. **Reproducible resolution — `package-lock.json`**: Records the added packages and their transitive dependencies.
  3. **Compiler resolution — `apps/backend/tsconfig.json`**: `module` and `moduleResolution` changed from `CommonJS` / `node` to `NodeNext` in the same worktree. The reason and the runtime effect are not recorded here; `@octokit/core` 7 declares `"type": "module"` and an `exports` map while the backend workspace is `"type": "commonjs"`.
- **Outcome:** Backend source imports Octokit packages that the backend workspace declares. A backend typecheck reported no errors once during development and was not re-run after the final refactors; no install audit, `npm ls` or runtime check of the `NodeNext` setting is recorded.

## 2026-08-14

### Clerk Next.js 7.7.5 Frontend Upgrade

- **Decision:** Upgrade the frontend Clerk SDK within its existing v7 major line without coupling it to a backend Clerk package migration; concurrent custom-auth changes remain separate auth-domain work.
- **Problem:** The frontend still declared `@clerk/nextjs` 7.4.1 while the reviewed target was 7.7.5.
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: Advances `@clerk/nextjs` to `^7.7.5` in the workspace that imports it.
  2. **Reproducible resolution — `package-lock.json`**: Records Clerk Next.js 7.7.5 and its compatible Clerk React, backend, shared, and TanStack Query transitive packages.
  3. **Scope boundary — auth source and backend dependencies**: Leaves backend Clerk packages unchanged and records the same-worktree login, recovery, and SSO behavior changes in the auth architecture domain instead of attributing them to package resolution.
- **Outcome:** The lockfile resolves `@clerk/nextjs` 7.7.5 for the frontend while backend Clerk packages remain unchanged; runtime authentication behavior was not exercised as part of this upgrade.

## 2026-08-12

### Next.js 16.3 Framework Alignment

- **Decision:** Upgrade the frontend from Next.js 16.2 to the latest stable 16.3 release while leaving the already-compatible React declarations unchanged.
- **Problem:** Next.js 16.2.12 restored stale Turbopack development output after current authentication CSS had been pulled, and its release line retained the older bundled PostCSS resolution.
- **Solution:**
  1. **Synchronized framework ownership — `apps/frontend/package.json`**: Advances `next` and `eslint-config-next` together to `^16.3.0` without broadening the upgrade to React or unrelated direct dependencies.
  2. **Reproducible resolution — `package-lock.json`**: Resolves the Next runtime, SWC platform packages, ESLint plugin, Sharp 0.35.3 image stack, and patched PostCSS graph shipped by Next.js 16.3.
  3. **Compatibility review — repository routes and configuration**: Confirms the app does not use the 16.3 behaviors most likely to require attention, including `generateStaticParams`, Cache Components, Partial Prefetching, Instant Navigation configuration, or a custom HMR endpoint.
- **Outcome:** The frontend now uses Next.js and its ESLint rules at 16.3.0, gaining the current Turbopack persistence, incremental-build, watcher, and development-diagnostics fixes without an application migration or codemod.

## 2026-08-06

### Aceternity Auth Background Prerequisites

- **Problem:** The frontend workspace did not declare the dependency set documented for the selected Aceternity copy-paste background examples.
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: Adds `clsx`, `motion`, and `tailwind-merge` to the workspace where auth background components are being developed.
  2. **Reproducible resolution — `package-lock.json`**: Records the installed packages and Motion 13 dependency graph produced by the workspace install.
  3. **Current usage boundary — `docs/architecture/dependency-management/README.md`**: Records that the current auth grid is CSS-only and does not yet import these prerequisites directly.
- **Outcome:** Subsequent Aceternity background variants can use the documented frontend dependencies without another installation, while their currently unused status remains explicit.

## 2026-08-04

### Exact HeroUI 3.2.3 Dependency Contract

- **Decision:** Keep HeroUI React and Styles on matching exact versions and leave React Aria peers lockfile-managed unless source ownership or an unmet peer requires direct declarations.
- **Problem:** The frontend's beta-era caret ranges could admit unreviewed component and styling changes, while HeroUI 3.2 externalized React Aria packages into its peer contract.
- **Solution:**
  1. **Frontend ownership — `apps/frontend/package.json`**: Pins `@heroui/react` and `@heroui/styles` to `3.2.3` and aligns `@internationalized/date` with the upgraded date-component graph.
  2. **Reproducible peer resolution — `package-lock.json`**: Records HeroUI 3.2.3, Tailwind Variants 3.3.0, and the compatible React Aria peer packages without adding unused direct application dependencies.
  3. **Durable upgrade policy — `docs/architecture/ui/adr/0001-pin-heroui-exact-versions.md`**: Requires synchronized exact pins and deliberate release, composition, dependency, and behavior review.
- **Outcome:** Routine installs cannot silently advance HeroUI, and future upgrades have an explicit owner and verification boundary.

## 2026-07-29

### Frontend Email-Masking Dependency

- **Problem:** The frontend did not have a reusable package for masking email addresses in privacy-sensitive UI such as password-recovery screens.
- **Solution:**
  1. **Frontend workspace ownership — `apps/frontend/package.json`**: Added `maskdata` as a frontend runtime dependency beside the password-recovery UI that imports it.
  2. **Recovery UI consumption — `apps/frontend/app/components/auth/forgot-password/reset-password-view.tsx`**: Uses the package's email-masking API for verification and new-password guidance.
  3. **Reproducible resolution — `package-lock.json`**: Records `maskdata` and the dependency graph produced by the install; because that lockfile diff also refreshes many existing transitive versions, it requires broader review than the one-line manifest change.
- **Outcome:** Password-recovery UI can mask the submitted email through a declared frontend dependency, while the unusually broad lockfile re-resolution remains visible as a review risk rather than being attributed solely to `maskdata`.

## 2026-05-23

### Low-Risk Audit Cleanup and Workspace Dependency Ownership

- **Decision:** Move app-only runtime dependencies out of the root manifest, align Prisma 7 backend packages, and keep only the verified `js-cookie` override.
- **Problem:** The root `package.json` declared frontend/backend runtime packages such as `next`, `react`, `@clerk/express`, and `openai`, which made dependency ownership unclear and left audit remediation harder to reason about.
- **Solution:**
  1. **Frontend ownership:** Kept `next`, `react`, `react-dom`, and `@clerk/nextjs` in `apps/frontend/package.json`, and added direct `@internationalized/date` ownership for frontend date utilities.
  2. **Backend ownership:** Added `@clerk/express` to `apps/backend/package.json` and aligned `@prisma/client`, `@prisma/adapter-pg`, and `prisma` on `7.8.0`.
  3. **Root cleanup:** Removed app runtime dependencies from root `package.json` and kept only the verified root `js-cookie` override.
  4. **Audit triage:** Verified `npm audit` now has no high-severity `js-cookie` finding; remaining moderate findings require upstream fixes or separate major migrations.
- **Outcome:** Dependency ownership now matches workspace source imports, the high-risk cookie advisory path is remediated, and remaining audit work is isolated to Prisma/Next upstream pins and the Vitest/Vite major migration.

---
