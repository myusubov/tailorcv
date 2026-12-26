# GitHub Analysis Pipeline Orchestration

> Endpoint, service, GitHub connection, and tree-fetching boundaries for repository analysis.

---

## 1. Core Philosophy

- GitHub API access belongs at the route/service boundary.
- Individual analyzers receive normalized data and do not fetch remote data.
- Client-facing GitHub responses must be mapped through explicit DTO mappers.

---

## 2. Architecture Overview

```text
GitHub repo IDs selected by user
  └─ POST /api/v1/auth/github/analyze
      ├─ require Clerk authentication
      ├─ require saved GitHub connection
      └─ validates the body (repository IDs and an idempotency key), calls createResume, queues the resume's generation job and returns the new resume id, or the existing one for a repeated key; the repository IDs are only recorded on the resume

analyzeGithubRepositories (called by the resume generation job, not by a route)
  └─ returns per-repository GitHub metadata, summaries, detected areas, maturity signals, architecture signals, candidate file paths and candidate file contents, plus `failedRepoIds` and `failedRepoNames` for selected repositories that could not be analyzed

GitHub user authorization
  └─ callback finds the app on the user's personal account, else redirects to installation
      └─ stores installation ID and short-lived installation token
          └─ protected GitHub routes refresh token before use
```

---

## 3. Key Files & Entry Points

| File                                                                                                               | Purpose                                                                                                                                                                                                                                                                                                                                     | When to Read                                               |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `apps/backend/src/routes/github.router.ts`                                                                         | Registers GitHub OAuth, repo listing, connection, and analyze routes.                                                                                                                                                                                                                                                                       | GitHub endpoint changes                                    |
| `apps/frontend/app/api/github/callback/route.ts`                                                                   | Receives GitHub's callback on the deployed frontend and forwards it to the backend with the user's session token.                                                                                                                                                                                                                           | GitHub connect changes                                     |
| `apps/backend/src/schemas/github.schema.ts`                                                                        | Zod request body schema (repository ids with full names, and idempotency key) and inferred type for the analyze route.                                                                                                                                                                                                                      | GitHub request validation changes                          |
| `apps/backend/src/controllers/github.controller.ts`                                                                | Reads validated selected repo IDs and the idempotency key, calls `createResume` and queues the generation job; a failed enqueue marks the resume `FAILED`.                                                                                                                                                                                  | GitHub request/response changes                            |
| `apps/backend/src/services/resume.service.ts`                                                                      | Creates the resume the analyze route returns and copies the user's profile data into it, or returns the existing resume for a repeated idempotency key; see onboarding [ADR 0001](../../onboarding/adr/0001-copy-profile-data-into-each-resume.md) and [ADR 0002](../../onboarding/adr/0002-store-idempotency-key-on-the-created-row.md).   | Analyze route behavior changes                             |
| `apps/backend/src/mappers/github.mapper.ts`                                                                        | Maps internal GitHub models into client-safe response DTOs with explicit field allowlists, and a repository listing item into the analysis response's `GithubRepositoryMetadata`.                                                                                                                                                           | GitHub response DTO changes                                |
| `apps/backend/src/middleware/github-auth.ts`                                                                       | Requires a saved GitHub connection after Clerk auth and attaches it to `res.locals.githubConnection`.                                                                                                                                                                                                                                       | GitHub-protected route changes                             |
| `packages/shared/src/types/github.ts`                                                                              | Defines full backend GitHub connection and client-safe public connection response types.                                                                                                                                                                                                                                                    | GitHub API contract changes                                |
| `apps/backend/prisma/schema.prisma`                                                                                | Persists the installation ID plus the cached, expiring installation token for each Clerk user.                                                                                                                                                                                                                                              | GitHub connection persistence changes                      |
| `apps/backend/src/services/github.service.ts`                                                                      | Builds the authorization and installation URLs, verifies callbacks, manages installation tokens, and fetches repositories, recursive trees (`fetchRepositoryTree`) and file text (`fetchRepoFile`) through the Octokit client.                                                                                                              | GitHub connection, token lifecycle or GitHub fetch changes |
| `apps/backend/src/services/github-analysis.service.ts`                                                             | Runs the analysis orchestration: fetches selected repos and trees, normalizes entries, reads candidate files, and returns per-repository analyses plus `failedRepoIds` and `failedRepoNames`. It decides which GitHub failures degrade one repository or file and which reject the call. The resume generation job calls it; no route does. | GitHub analysis orchestration changes                      |
| `apps/backend/src/lib/octokit.ts`                                                                                  | Octokit client factory: pinned REST API version, pagination, retry and fail-fast throttling plugins.                                                                                                                                                                                                                                        | GitHub client behavior changes                             |
| `apps/backend/src/lib/octokit-error.ts`                                                                            | Translates an Octokit `RequestError` into an `AppError` by what the failure means.                                                                                                                                                                                                                                                          | GitHub error mapping changes                               |
| `apps/backend/src/middleware/error.ts`                                                                             | Global error handler; applies the Octokit error mapping to every `RequestError`.                                                                                                                                                                                                                                                            | GitHub error response changes                              |
| `apps/backend/src/routes/analysis.router.ts`, `controllers/analysis.controller.ts`, `services/analysis.service.ts` | `GET /api/v1/analyses` lists the user's stored analyses for the Projects page, last analyzed first. `listAnalysesForUser` reads the repository's details and technologies from the row's JSON; a technology that is primary in one area is left out of the related ones.                                                                    | Projects page data changes                                 |
| `packages/shared/src/types/github-analysis.ts`                                                                     | Analysis response contract (`AnalyzeGithubReposResponse`, `AnalyzedGithubRepository`, `CandidateFileContent`) and the analyzer's public result types. The analyze route no longer returns it; it returns `CreateResumeResponse` from `packages/shared/src/types/resume.ts`.                                                                 | Analysis response changes                                  |
| `apps/backend/src/utils/github-utils.ts`                                                                           | Shared pure GitHub helpers: raw tree types, full-name parsing, and tree entry normalization.                                                                                                                                                                                                                                                | Tree normalization or repo parsing changes                 |

---

## 4. Data Flow

### 4.1 Analyze Endpoint Flow

```mermaid
flowchart TD
  FE[GitHub onboarding Analyze] --> Route[POST /api/v1/auth/github/analyze]
  Route --> Clerk[requireClerkAuth]
  Clerk --> GitHubAuth[requireGithubConnection]
  GitHubAuth --> Validate[validateBody]
  Validate --> Controller[analyzeGithubRepos]
  Controller --> Service[createResume]
  Service --> Enqueue[enqueueResumeGeneration]
  Enqueue --> Response[Return the new resume id]
```

`requireGithubConnection` still runs first and can refresh the installation token, so the GitHub failures in 6.3 (reconnect, suspended app, rate limit, GitHub outage) can still reach this route even though `createResume` does not call GitHub. If queueing fails because Redis is down, the controller marks the resume `FAILED` (`SERVICE_UNAVAILABLE`) and still returns its id.

### 4.2 Analysis Service Flow (called by the generation job)

`analyzeGithubRepositories` runs inside the resume generation job (see the onboarding [ADR 0003](../../onboarding/adr/0003-generate-resume-content-in-a-queue-worker.md)), after the job refreshes the installation token. Its flow:

```mermaid
flowchart TD
  Service[analyzeGithubRepositories] --> Tree[fetchRepositoryTree per repository]
  Tree --> Analyzer[analyzeProjectStructure]
  Analyzer --> Files[fetchRepoFile per candidate path]
  Files --> Response[Return per-repository analyses and failedRepoIds]
```

`fetchRepositoryTree` failures with 404, 409 or 422 put the repository in `failedRepoIds`. `fetchRepoFile` returns `null` for a 404, so that candidate file gets `content: null`. Every other GitHub failure rejects the whole call; see 6.3.

When none of the selected repositories is found, the service no longer throws a 400: every id is returned in `failedRepoIds`, and the job marks the resume `FAILED` with `GITHUB_REPO_ANALYSIS_FAILED`. `failedRepoNames` holds the full names of failed repositories that GitHub still listed; the job saves them on the resume when some, but not all, failed.

---

## 5. Component / Module Structure

```text
apps/backend/src/
├── routes/
│   └── github.router.ts
├── controllers/
│   └── github.controller.ts
├── lib/
│   ├── octokit.ts
│   └── octokit-error.ts
├── middleware/
│   ├── error.ts
│   └── github-auth.ts
├── mappers/
│   └── github.mapper.ts
├── utils/
│   └── github-utils.ts
└── services/
    ├── github-analysis.service.ts
    └── github-analysis/
        ├── project-structure/            # implemented
        ├── dependency-config-analyzer.ts # future
        ├── source-code-analyzer.ts       # future
        ├── test-quality-analyzer.ts      # future
        ├── readme-docs-analyzer.ts       # future
        ├── ci-cd-analyzer.ts             # future
        ├── commit-analyzer.ts            # future
        └── pull-request-analyzer.ts      # future
```

---

## 6. Patterns & Conventions

### 6.1 Analyzer Boundary

- **Rule**: Analyzers receive normalized data and return structured results.
- **Rule**: GitHub API calls belong in orchestration/service code, not inside individual analyzers.
- **Rule**: Use one object parameter for exported functions.
- **Anti-pattern**: Do not pass repo IDs into analyzers and let each analyzer refetch the same GitHub data.

### 6.2 GitHub Connection Boundary

- **Rule**: GitHub-token routes must run `requireClerkAuth` before `requireGithubConnection`.
- **Rule**: `requireGithubConnection` refreshes an installation token that is within five minutes of expiration before attaching `res.locals.githubConnection`.
- **Rule**: `/connection` remains Clerk-only because it is the status endpoint used to detect whether the user is connected.
- **Rule**: `/connection` must return `GitHubConnectionResponse | null` and must never expose the installation ID or stored installation token to the browser.
- **Rule**: Any client response derived from a token-bearing/internal GitHub object must use a response DTO mapper with an explicit field allowlist.

### 6.3 GitHub Client and Failure Handling

- **Rule**: Calls made through `createOctokit` throw Octokit's `RequestError` for every non-2xx response (404 included); a network failure also arrives as a `RequestError` with status 500. The client does not retry 400, 401, 403, 404, 409, 410, 422, 429 or 451, does not wait out a rate limit, and pins `x-github-api-version`.
- **Rule**: The global error handler converts every `RequestError` with `mapOctokitErrorToAppError`:

| GitHub response                                                                      | `ErrorCode`                                    | HTTP status |
| ------------------------------------------------------------------------------------ | ---------------------------------------------- | ----------- |
| 429, or 403 with `retry-after`, `x-ratelimit-remaining: 0` or a "rate limit" message | `RATE_LIMIT_EXCEEDED` (message carries a wait) | 429         |
| 401, or any other 403                                                                | `GITHUB_CONNECTION_REQUIRED`                   | 401 / 403   |
| 404 on `/app/installations/{id}` or its `/access_tokens` (app uninstalled)           | `GITHUB_CONNECTION_REQUIRED`                   | 403         |
| 5xx, including network failures                                                      | `GITHUB_API_ERROR`                             | 502         |
| Any other 4xx (the request we built was wrong)                                       | `INTERNAL_ERROR`                               | 500         |

- **Rule**: The resume generation job applies the same mapping after its last failed attempt (`getFailureReason`), and stores `GITHUB_API_ERROR` and `RATE_LIMIT_EXCEEDED` on the resume as `SERVICE_UNAVAILABLE`; see onboarding [ADR 0005](../../onboarding/adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md).
- **Rule**: A suspended installation is not produced by the mapper. `getValidGithubConnection` detects it only when it refreshes a token, throws `GITHUB_APP_SUSPENDED` with status 403 and saves no token, so a retry runs the check again. The resume job also asks GitHub after its last attempt was refused access with a still-fresh token ([ADR 0005](../../onboarding/adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)).
- **Rule**: The analysis service decides that a tree failure is local: a tree request answered with 404, 409 or 422 puts that repository in `failedRepoIds`. A missing file is handled inside `fetchRepoFile`, which returns `null` for a 404 (so the candidate file gets `content: null`) and rethrows everything else; the analysis service has no per-file catch. Everything else is rethrown, because it affects every repository (rate limit, rejected token, GitHub outage) or is not understood.
- **Anti-pattern**: Catching all errors around `fetchRepoFile` or `fetchRepositoryTree`. It hides rate limits and the reconnect flow behind empty results.
- **Limit**: `exchangeCodeForToken`, `verifyGithubUserCanAccessInstallation`, `getGitHubUser`, `fetchRepoCommits`, `fetchRepoPullRequests` and `fetchRepoReadme` still use raw `fetch` and raise their own `AppError`s; the mapping above does not apply to them.

---

## 7. Integration Points

| Domain                     | Relationship                                                                                                                                                                                                       | Key Interface                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| Onboarding                 | GitHub repo selection calls the analyze route, which creates a resume and queues its generation job; `GitHubStep` maps the error codes in 6.3 to error pages or toasts. The job calls `analyzeGithubRepositories`. | `AnalyzeGithubReposInput`, `CreateResumeResponse` |
| Auth                       | GitHub-token routes require Clerk auth and saved GitHub connection middleware.                                                                                                                                     | `requireClerkAuth`, `requireGithubConnection`     |
| Project structure analysis | Service normalizes GitHub tree entries before invoking the analyzer.                                                                                                                                               | `AnalyzeProjectStructureInput`                    |

### 7.1 GitHub App Connection & Environment Configuration

The backend connects to GitHub through a repository-scoped GitHub App. The installation is the durable connection boundary; a GitHub user authorization token is used only during the callback to identify the GitHub user.

1. **Initiation (`POST /api/v1/auth/github`)**: Generates a cryptographically random 32-byte Base64URL `state`, stores `github_oauth_state:<state> -> clerkUserId` in Redis with a 15-minute TTL, and returns `{ authUrl }` pointing to `https://github.com/login/oauth/authorize` with `client_id`, `state` and `redirect_uri` (`GITHUB_APP_CALLBACK_URL`). The frontend calls this through `initiateGithubAuth` rather than a direct browser redirect, so failures surface as a normal action error instead of a raw page.
2. **Callback (`GET /api/v1/auth/github/callback`)**: A signed-out request is redirected to the login page (`requireClerkAuthOrRedirect`). Otherwise it consumes the state with Redis `GETDEL`, confirms the matching Clerk user, exchanges the code, reads the GitHub login and looks up the app on that personal account. A suspended installation redirects to `status=app_suspended`. With no installation it redirects to `.../apps/<GITHUB_APP_SLUG>/installations/new` with a new state. The installation URL takes no `redirect_uri`, so after installing GitHub uses the app's first Callback URL.
   - **Limit:** organization installations are not supported. A callback with an `installation_id` and no personal installation only checks access and sends no response.
   - **Deployed:** Clerk's session cookie stays on the frontend's domain, so the Callback URL is the frontend route `GET /api/github/callback`, which calls this endpoint with the session token and passes its redirect back (see [ADR 0004](adr/0004-receive-the-github-callback-on-the-frontend.md)). It gives up after 15 seconds and sends the user to `status=error`. Not tested.
   - **Apps:** local development uses `tailorcv-local`, returning straight to the backend. The Fly backend uses `tailorcv-dev`, returning to the frontend route.
3. **Connection persistence**: The callback signs an app JWT (nine-minute lifetime, issued sixty seconds in the past), obtains a short-lived installation token through Octokit, and upserts `installationId`, `installationAccessToken`, and its expiration. GitHub-protected routes refresh the token with a five-minute buffer before using it; a refresh first reads the installation and throws `GITHUB_APP_SUSPENDED` when it is suspended. The former single retry of a 401 on token creation was removed with the move to Octokit.
4. **Migration boundary**: The migration deletes legacy OAuth connection records because they cannot be converted into GitHub App installations; affected users reconnect through the installation flow.

The backend validates GitHub App configuration through `apps/backend/src/config/env.ts` (`GITHUB_APP_SLUG`, `GITHUB_APP_ID`, `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, `GITHUB_APP_CALLBACK_URL`, and normalized PEM `GITHUB_APP_PRIVATE_KEY`). Temporary legacy aliases stay confined to the configuration boundary while call sites transition.

---

## 8. Implementation Status

- [x] Analyze route accepts selected repository IDs, creates a resume, queues its generation job and returns its id (2026-11-06; queueing 2026-11-20); the analysis runs in the job, not in the request
- [x] Analyze route requires an `idempotencyKey` and returns the same resume for a repeated key (2026-11-07, no test)
- [x] Analysis service returns project-structure summaries and detected areas for selected repositories
- [x] Run the analysis service after the resume is created (2026-11-20, inside the generation job)
- [x] Analysis result carries `failedRepoNames`, and none-found no longer throws a 400 (2026-11-20, existing analysis tests not re-run)
- [x] GitHub connection middleware boundary
- [x] GitHub App installation connection and installation-token refresh
- [x] Client-safe GitHub response mapper
- [x] Analyze response carries per-repository GitHub metadata (name, description, URL, topics, fork flag, language) from the repo listing, not the tree
- [x] Recursive GitHub tree fetcher (`fetchRepositoryTree` in `github.service.ts` since 2026-10-23; the separate `github-tree-fetcher.ts` was removed)
- [x] Tree entry normalization
- [x] Octokit client with pagination, retry and fail-fast throttling for installation, repository, tree and file requests
- [x] Octokit failures mapped to `ErrorCode`s in the global error handler
- [x] Repositories that cannot be analyzed reported in `failedRepoIds` while the others still return
- [x] Candidate file contents read per repository and returned as `candidateFileContents` (unverified, see Risks)
- [x] Stored analyses listed for the Projects page (2026-12-27; not called with a signed-in user, no test)
- [ ] Reuse a stored analysis for a new resume: today only a retry does, and every new resume analyzes its repositories again
- [ ] Analyze a repository without creating a resume, for **Add project** and **Re-analyze**
- [ ] Multi-analyzer orchestration beyond project structure
- [ ] Evidence aggregator
- [x] AI resume synthesis integration (2026-11-20, Gemini in the generation job; see the onboarding domain)

---

## 9. Risks & Mitigations

| Risk                                                                              | Mitigation                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OAuth token leaks into client response                                            | Always map internal GitHub connection models through `github.mapper.ts`.                                                                                                                                                                                                                                                                  |
| Legacy OAuth connections are treated as GitHub App installations                  | Delete incompatible records in the migration and require affected users to reconnect.                                                                                                                                                                                                                                                     |
| An installation token expires during a protected request                          | Refresh cached tokens five minutes before expiry in `requireGithubConnection`.                                                                                                                                                                                                                                                            |
| Analyzers refetch the same GitHub data repeatedly                                 | Keep analyzers pure and pass normalized tree/file data from the service layer.                                                                                                                                                                                                                                                            |
| Analysis output becomes a final contract too early                                | Keep analysis output explicit and document future pipeline stages separately.                                                                                                                                                                                                                                                             |
| A per-file or per-repository catch swallows a connection-wide failure             | Handle only the statuses listed in 6.3 locally and rethrow everything else.                                                                                                                                                                                                                                                               |
| An installation with more than 100 repositories lists only the first 100          | Known limit: `fetchGithubRepos` fetches one page, sorts it by `pushed_at` and pagination is deferred. The picker's `total_count` is the number of repositories returned, not the installation's real total.                                                                                                                               |
| One rate-limited or failing request fails every selected repository               | By design: those failures are shared, so the call rejects with `RATE_LIMIT_EXCEEDED` or `GITHUB_API_ERROR`. An analyze call fires one file request per candidate path (a capped list per repository, three repositories at most), all at once.                                                                                            |
| The 2026-10-23 Octokit migration and candidate file reads are unverified          | No test or lint was run, so `octokit-error.test.ts` and `error.test.ts` are unchecked, and the backend typecheck was not re-run after the final refactors. One unauthenticated read-only request to the public contents endpoint confirmed that Octokit's `%2F`-encoded nested paths return file text and that a missing file throws 404. |
| `apps/backend/tsconfig.json` moved to `NodeNext` in the same worktree             | The reason and runtime effect are not recorded or verified here; see the dependency-management changelog.                                                                                                                                                                                                                                 |
| GitHub routes, including `POST /api/v1/auth/github/analyze`, are not rate limited | Deliberate as of 2026-10-27 (the reason is not recorded). `middleware/rateLimiter.ts`, which defined the unused limiters, was deleted on 2026-11-20. Clerk auth still gates every GitHub route, and the Octokit client fails fast with `RATE_LIMIT_EXCEEDED` when GitHub throttles.                                                       |

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Architecture decisions:** [adr/](adr/)
- Historical domain-level entries may also live in the parent changelog.
