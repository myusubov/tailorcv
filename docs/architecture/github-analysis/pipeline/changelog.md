# GitHub Analysis Pipeline Changelog

> Chronological implementation history for GitHub Analysis Pipeline. Add new entries at the top.

---

Historical pipeline entries currently live in the parent GitHub Analysis changelog: [../changelog.md](../changelog.md).

## 2027-01-02

### Unused GitHub Functions Removed

- **Problem:** About a third of `github.service.ts` was functions that nothing called.
- **Solution:**
  1. **Service — `apps/backend/src/services/github.service.ts`, `types/github.ts`**: Removed `fetchRepoCommits`, `fetchRepoPullRequests`, `fetchRepoReadme` and `detectRepoTechStack`, with the types only they used.
  2. **Error codes — `packages/shared/src/types/errors.ts`**: Removed `GITHUB_COMMITS_FETCH_FAILED`, `GITHUB_PULL_REQUESTS_FETCH_FAILED` and `GITHUB_FILE_FETCH_FAILED`, which only those functions raised.
- **Outcome:** No behavior changed.

## 2026-12-27

### Stored Analyses Listed for the Projects Page

- **Decision:** The endpoint and queries are named `analyses`, although the page says "Projects", because the `Project` table already means a project inside a resume.
- **Problem:** Nothing let a user see which repositories TailorCV has analyzed.
- **Solution:**
  1. **Backend — `apps/backend/src/services/analysis.service.ts`, `analysis.controller.ts`, `analysis.router.ts`**: `GET /api/v1/analyses` returns each stored analysis's name, description, link, language, technologies and last analysis date. Related technologies leave out the primary ones.
  2. **Frontend reads — `lib/data/analyses.ts`, `app/api/analyses/route.ts`, `lib/queries/analyses.queries.ts`**: `analysisQueries.list()`, fresh for 60 seconds. The page is in the [UI changelog](../../ui/changelog.md).
- **Outcome:** The endpoint answers 401 without a sign-in. It was not called with a signed-in user, and no test covers it.

## 2026-12-26

### Deployed GitHub Callback Received on the Frontend

- **Problem:** The Fly backend's callback could not see Clerk's session cookie, so a deployed connect ended on a 404 after the login page forwarded the signed-in user.
- **Solution:**
  1. **Forwarding route — `apps/frontend/app/api/github/callback/route.ts`**: Calls the backend callback with the same query and the session token, then redirects to the address it returns. A signed-out user goes to the session-expired login notice; any other failure shows `status=error`.
  2. **Redirect option — `apps/frontend/lib/api/backend.ts`**: `backendFetch` accepts `redirect`, so the route can read the backend's redirect instead of following it.
  3. **External state**: `GITHUB_APP_CALLBACK_URL` on Fly points at the frontend route; the `tailorcv-dev` app needs the same Callback URL.
- **Outcome:** The deployed connect has not been tested.

### Connecting When the App Is Already Installed, and on the Deployed Backend

- **Problem:** Connect always opened the installation page, which does not return to TailorCV when the app is already installed. The deployed backend shared one GitHub App with local development, so GitHub returned a new install to `localhost`.
- **Solution:**
  1. **Authorize first — `apps/backend/src/services/github.service.ts`**: Connect returns GitHub's authorization URL with `redirect_uri`. `getUserInstallation` looks up the app on the user's personal account; the installation URL is used only when there is none.
  2. **Callback — `apps/backend/src/controllers/github.controller.ts`**: A suspended installation redirects to `status=app_suspended` without saving a connection.
  3. **Signed out — `apps/backend/src/middleware/auth.ts`, `routes/github.router.ts`**: `requireClerkAuthOrRedirect` sends the callback to the login page's session-expired notice instead of returning JSON.
  4. **Screen — `apps/frontend/app/components/onboarding/github/github-step.tsx`**: Shows the suspended page for `app_suspended` and a loading state on **Reconnect GitHub**.
  5. **Two GitHub Apps (external state)**: The existing app was renamed `tailorcv-local`. A new `tailorcv-dev` app points at the Fly backend; its keys and `FRONTEND_URL` (the Vercel `dev` branch domain) were set as Fly secrets.
- **Outcome:** New install, already installed, suspended, expired state and signed-out redirect were checked by hand locally, before a later cleanup of the same code. The deployed connect was not tested and is expected to fail (see 7.1 in the README). Organization installs no longer work. Both typechecks and the backend and frontend tests passed, as did lint on `github-step.tsx`; no test covers the new connect flow.

## 2026-12-25

### Repositories Listed Most Recently Pushed First

- **Problem:** The picker showed repositories in whatever order GitHub returned them, so a user's current work could be far down the list.
- **Solution:**
  1. **Sort — `apps/backend/src/services/github.service.ts`**: `fetchGithubRepos` sorts its page by `pushed_at`, with a missing date last. GitHub's endpoint has no sort option.
  2. **Type — `packages/shared/src/types/github.ts`**: `GitHubRepo` gains `pushed_at`.
- **Outcome:** Only the first 100 repositories are sorted, so a newer one beyond them is still not listed. A push by a bot counts as recent. The analysis job uses the same function and finds repositories by id, so the order does not affect it. No test covers the order.

## 2026-12-24

### One Function Returns a Usable GitHub Connection

- **Problem:** Callers had to read the connection and then pass it to a second function to refresh its token.
- **Solution:**
  1. **Service — `apps/backend/src/services/github.service.ts`**: `getValidGithubConnection(userId)` replaces `getValidInstallationToken`, and the suspended lookup is exported as `isInstallationSuspended`.
  2. **Callers — `apps/backend/src/middleware/github-auth.ts`, `services/resume-generation.service.ts`**: both call the new function; see the [onboarding changelog](../../onboarding/changelog.md#suspended-app-found-after-a-refused-request).
- **Outcome:** Token refresh is meant to behave as before. The fakes in `resume-generation.service.test.ts` were updated, and lint, typecheck and tests passed.

## 2026-11-20

### Analysis Runs in the Resume Generation Job

- **Decision:** The analysis service is called by the resume generation job, and it reports a total failure as data instead of throwing; see the onboarding [ADR 0003](../../onboarding/adr/0003-generate-resume-content-in-a-queue-worker.md).
- **Problem:** Since 2026-11-06 nothing called `analyzeGithubRepositories`, and the job needs to tell a failed repository from a missing one and to name the failed ones.
- **Solution:**
  1. **Caller — `apps/backend/src/services/resume-generation.service.ts`**: `generateResume` calls the service with the installation token it refreshed; the analyze route still does not.
  2. **Result — `apps/backend/src/services/github-analysis.service.ts`, `packages/shared/src/types/github-analysis.ts`**: The result has `failedRepoNames` (full names of failed repositories that GitHub still listed). The `BAD_REQUEST` thrown when none of the selected repositories was found was removed; every id is returned in `failedRepoIds` instead.
  3. **Route — `apps/backend/src/controllers/github.controller.ts`**: After `createResume`, `analyzeGithubRepos` queues the job; a failed enqueue marks the resume `FAILED` with `SERVICE_UNAVAILABLE` and the route still returns the id.
  4. **Removed — `apps/backend/src/middleware/rateLimiter.ts`, `apps/backend/src/middleware/idempotency.ts`**: Both files were deleted; no route used either.
- **Outcome:** The job marks the resume `FAILED` with `GITHUB_REPO_ANALYSIS_FAILED` when every repository fails, and saves `failedRepoNames` otherwise. Checked by hand through the generation job; `github-analysis.service.test.ts` was changed but not re-run, and no lint or typecheck was run.

## 2026-11-07

### Analyze Route Requires an Idempotency Key

- **Problem:** A retry of the analyze call after the frontend's 15-second timeout created a second resume.
- **Solution:**
  1. **Schema — `apps/backend/src/schemas/github.schema.ts`**: The request body now requires `idempotencyKey` (a UUID) beside `repoIds`.
  2. **Controller and service — `apps/backend/src/controllers/github.controller.ts`, `apps/backend/src/services/resume.service.ts`**: The key is passed to `createResume`, which returns the first resume created for that user and key. See the [onboarding changelog](../../onboarding/changelog-archive-2026-h2.md#idempotency-key-stops-duplicate-resumes) and [onboarding ADR 0002](../../onboarding/adr/0002-store-idempotency-key-on-the-created-row.md).
- **Outcome:** A request without a key fails body validation, and the frontend always sends one. The route does not use the Redis `idempotency()` middleware. No test, lint or typecheck was run.

## 2026-11-06

### Analyze Route Creates a Resume Instead of Running Analysis

- **Decision:** `POST /api/v1/auth/github/analyze` creates a resume immediately and returns its id; repository analysis is no longer part of the request.
- **Problem:** The route ran the whole analysis inside the request and returned its result, but the resume now exists before any analysis, and analysis is meant to run afterwards.
- **Solution:**
  1. **Controller — `apps/backend/src/controllers/github.controller.ts`**: `analyzeGithubRepos` calls `createResume` with the Clerk user id and the selected repository ids as strings, and responds with `CreateResumeResponse`. The import and call of `analyzeGithubRepositories` were removed, so the service has no caller.
  2. **Service — `apps/backend/src/services/resume.service.ts`**: New `createResume`; see the onboarding changelog and ADR 0001 for what it copies.
  3. **Contract — `packages/shared/src/types/resume.ts`**: `CreateResumeResponse` (`{ id }`) is shared by the backend service output and the frontend `AnalyzeGithubReposOutput`.
  4. **Unchanged — `apps/backend/src/routes/github.router.ts`**: `requireClerkAuth` and `requireGithubConnection` still run before the controller, so a stale installation token is still refreshed and its failures still reach this route.
- **Outcome:** The route no longer returns per-repository analyses or `failedRepoIds`. `analyzeGithubRepositories` and its tests stay in the codebase, unused by any route. Nothing runs repository analysis after the resume is created yet. No test, lint or typecheck was run for this change.

## 2026-10-27

### Rate Limiting Not Applied to GitHub Routes

- **Decision:** No backend route applies a rate limiter. The owner removed rate limiting on purpose; the reason was not recorded.
- **Problem:** The AI chat routes were the only routes that applied a limiter. `githubAuthRateLimiter`, `githubApiRateLimiter` and `globalRateLimiter` were already defined but not applied (the global one is commented out in `apps/backend/src/server.ts`).
- **Solution:**
  1. **Chat limiters removed — `apps/backend/src/middleware/rateLimiter.ts`**: `aiChatRateLimiter` and `aiConversationCrudRateLimiter` were deleted with the chat router.
  2. **Guidance updated — `CLAUDE.md`**: The backend route pattern no longer tells contributors to apply a limiter, and says none is applied on purpose.
  3. **Risk recorded — pipeline README, Risks & Mitigations**: The analyze endpoint and the other GitHub routes are listed as unthrottled.
- **Outcome:** The unused GitHub and global limiters stay in place for a later decision. No ADR was written because the rationale and alternatives are not recorded. Not verified: no request-level check of the unthrottled routes was run.

## 2026-10-23

### Candidate File Contents in the Analyze Response

- **Decision:** Read the files the analyzer picks and return their text beside the structure analysis, so later steps do not have to re-fetch them. The failure rule is recorded in [ADR 0002](adr/0002-scope-github-failures-by-blast-radius.md).
- **Problem:** `candidateFilesToInspect` was always empty and the analyze response carried paths only, so nothing could say what a project does.
- **Solution:**
  1. **Per-path read — `apps/backend/src/services/github-analysis.service.ts`**: After `analyzeProjectStructure`, each path in `candidateFilesToInspect` is read with `fetchRepoFile`, all paths of a repository in parallel, and returned as `candidateFileContents` (`{ path, content }`).
  2. **Text request and missing files — `apps/backend/src/services/github.service.ts`**: `fetchRepoFile` asks for GitHub's raw media type, so no base64 decoding is needed. It returns `null` for a 404 and when the response is not text (for example a directory), and rethrows every other error. The analysis service has no per-file catch, so those errors reach the global error handler and reject the call.
  3. **Contract — `packages/shared/src/types/github-analysis.ts`**: Adds `CandidateFileContent` and `candidateFilesToInspect` / `candidateFileContents` to `AnalyzedGithubRepository`.
- **Affected files:** `apps/backend/src/services/github-analysis.service.ts`, `apps/backend/src/services/github.service.ts`, `packages/shared/src/types/github-analysis.ts`, `apps/backend/src/types/github.ts`.
- **Outcome:** The analyze response includes file text for the picked files. `CandidateFileContent.error` exists but no path sets it. A read-only unauthenticated request to a public repository confirmed that a nested path is accepted in Octokit's `%2F`-encoded form, that raw text comes back as a string, that a directory path returns an array, and that a missing file throws 404. The backend typecheck reported no errors once during development and was not re-run after the final refactors; no test or lint was run. Candidate paths per repository are capped at 10 (tier two) and 5 (tier three) beyond the uncapped tier one.

### Octokit Client and GitHub Failure Handling

- **Decision:** Move installation, repository, tree and file requests to one Octokit client and map its errors to `ErrorCode`s in the global error handler; degrade a repository or file only for statuses that concern that unit ([ADR 0002](adr/0002-scope-github-failures-by-blast-radius.md)).
- **Problem:** GitHub requests used raw `fetch` with per-call 502 `AppError`s. A revoked or suspended installation, a rate limit, a GitHub outage and a missing resource were not told apart, and one failing tree rejected the analysis for every selected repository.
- **Solution:**
  1. **Client — `apps/backend/src/lib/octokit.ts`**: `createOctokit(token)` builds the client from the individual `@octokit` packages (the `octokit` umbrella pulls in `@octokit/app`, which has no CommonJS entry and fails to load under `tsx`), adds pagination, retry (no retry for 400, 401, 403, 404, 409, 410, 422, 429, 451) and throttling that fails fast on a rate limit, and pins `x-github-api-version` to `2026-03-10`.
  2. **Error mapping — `apps/backend/src/lib/octokit-error.ts`, `apps/backend/src/middleware/error.ts`**: `mapOctokitErrorToAppError` produces `RATE_LIMIT_EXCEEDED`, `GITHUB_CONNECTION_REQUIRED`, `GITHUB_API_ERROR` or `INTERNAL_ERROR` (table in the pipeline README, 6.3); `errorHandler` applies it to every `RequestError`. The same edit removed the cockatiel resilience branch from `errorHandler`; `handleResilienceError` is still called directly by `ai-chat.controller.ts`, and the reason for the removal is not recorded.
  3. **Service calls — `apps/backend/src/services/github.service.ts`**: Installation token creation (no longer retried on 401; JWT lifetime shortened from 10 to 9 minutes), the suspended-installation check in `getValidInstallationToken` (`GITHUB_APP_SUSPENDED`), `fetchGithubRepos` (still limited to the first 100 repositories, with pagination deferred, and now returning the array), `fetchRepositoryTree` (moved here from the deleted `github-analysis/github-tree-fetcher.ts`) and `fetchRepoFile` use the client.
  4. **Partial results — `apps/backend/src/services/github-analysis.service.ts`**: A selected repository missing from the installation list, or whose tree answers 404, 409 or 422, goes to `failedRepoIds` while the others return; the call fails with 400 only when none of the selected repositories is found.
  5. **Response shapes — `apps/backend/src/controllers/github.controller.ts`, `packages/shared/src/types/`**: `getGithubRepos` responds `{ total_count, repositories }`, analyze responds with `AnalyzeGithubReposResponse` directly instead of `{ result }`, and `ErrorCode` gains `GITHUB_API_ERROR` and `GITHUB_APP_SUSPENDED`. The analyze contract moved from backend and frontend copies to `packages/shared/src/types/github-analysis.ts`.
- **Affected files:** `apps/backend/src/lib/octokit.ts`, `apps/backend/src/lib/octokit-error.ts`, `apps/backend/src/middleware/error.ts`, `apps/backend/src/services/github.service.ts`, `apps/backend/src/services/github-analysis.service.ts`, `apps/backend/src/controllers/github.controller.ts`, `apps/backend/src/types/github.ts`, `apps/backend/src/mappers/github.mapper.ts`, `packages/shared/src/types/errors.ts`, `packages/shared/src/types/github-analysis.ts`, `packages/shared/src/index.ts`.
- **Outcome:** Each GitHub failure meaning has one code and status, and repository-specific failures no longer fail the whole analysis. Known limits: `exchangeCodeForToken`, `verifyGithubUserCanAccessInstallation`, `getGitHubUser`, commits, pull requests and README requests still use raw `fetch`; the 422 tree status is handled without a recorded reason; `octokit-error.test.ts` and `error.test.ts` were written but not run, and no lint was run (see the previous entry for the typecheck).

## 2026-08-21

### OAuth State TTL Extended

- **Problem:** The 5-minute Redis TTL on `github_oauth_state:<state>` (`apps/backend/src/services/github.service.ts`) could expire before a user completed the GitHub App installation authorization redirect.
- **Solution:** Extended the TTL to 15 minutes (`EX 900`).
- **Outcome:** Callback state remains valid for longer installation flows while still expiring and single-use via `GETDEL`.

## 2026-08-19

### GitHub App Installation Connection and Token Lifecycle

- **Problem:** The prior broad OAuth connection stored user identity and a long-lived token, used replayable stateless JWT state, and could not represent a repository-scoped GitHub App installation.
- **Solution:**
  1. Updated `getGithubAuthUrl` in `apps/backend/src/services/github.service.ts` to generate random 32-byte Base64URL states and persist `github_oauth_state:<state> -> clerkUserId` in Redis for 5 minutes (`EX 300`).
  2. Routed authorization redirects to `https://github.com/apps/<GITHUB_APP_SLUG>/installations/new?state=<state>`.
  3. Updated `handleGithubCallback` in `apps/backend/src/controllers/github.controller.ts` to atomically consume and validate state, verify the authorized GitHub user can access the returned installation, and create an installation token with an app-signed JWT.
  4. Replaced legacy connection fields in `apps/backend/prisma/schema.prisma` with the installation ID, cached installation token, and expiration; the accompanying migration deletes incompatible legacy OAuth records.
  5. Updated `requireGithubConnection` and `apps/backend/src/services/github.service.ts` to refresh a token that is within five minutes of expiry before protected GitHub operations.
  6. Narrowed `GitHubConnectionResponse` and the onboarding picker contract so the browser receives connection status and installation-repository results without GitHub account identity or token-bearing fields.
- **Outcome:** GitHub access is installation-scoped, callback state is single-use and server-side, protected operations use renewable short-lived tokens, and legacy connections require an explicit reconnect.

## 2026-08-18

### GitHub App Environment Preparation

- Replaced the backend environment schema's OAuth-only keys with required
  GitHub App identity, user authorization, callback, and private-key settings.
- Normalized escaped PEM newlines during environment loading.
- Added temporary legacy aliases inside the config boundary so the existing
  OAuth service remains buildable until its redirect and token flow is replaced.
