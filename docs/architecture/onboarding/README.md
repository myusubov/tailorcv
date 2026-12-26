# Onboarding: GitHub Import and Resume Generation

> Onboarding connects a user's GitHub, lets them pick up to three repositories and creates a resume from them. The backend queues a job that generates the content, and the user follows it on the resume's page. GitHub is the only path: upload and manual entry were removed on 2026-12-25.

---

## 1. Core Philosophy

### 1.1 Design Pillars

| Pillar                  | Description                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **One path**            | `/onboarding` always renders the GitHub step. There is no method choice.                                                                    |
| **One card per screen** | The connect screen and the repository picker use the auth pages' card and artwork, so onboarding looks like the next step after signing up. |
| **Progressive loading** | Only the GitHub connection check blocks the page. Repositories load inside the picker.                                                      |

### 1.2 Key Decisions

- **The picks show the limit**: the sheet beside the list has one slot per allowed repository. At the limit, the other rows are disabled and the text under the title says to remove one.
- **Most recently pushed first**: the backend sorts the repositories by `pushed_at`, because `updated_at` also changes when only the description does. A push by a bot, or to any branch, counts too.

---

## 2. Architecture Overview

```text
app/onboarding/layout.tsx            # OnboardingGate: signed in
  └─ app/onboarding/page.tsx
       └─ GitHubStep
            ├─ GitHubConnectView
            │    └─ GitHubResumePreview
            ├─ GitHubRepoSelectionView
            │    ├─ GitHubRepoList → GitHubRepoRow
            │    ├─ GitHubRepoPickChips     # Phones
            │    └─ GitHubRepoPicksSheet    # From md up
            └─ ErrorState / GlobalLoading
```

---

## 3. Key Files & Entry Points

> **For AI**: When asked to work on this domain, start by reading these files.

| File                                                                                              | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | When to Read                                       |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `apps/frontend/app/onboarding/page.tsx`                                                           | Renders the GitHub step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Any onboarding route-level change.                 |
| `apps/frontend/app/components/onboarding/github/github-step.tsx`                                  | Handles GitHub connection, installation-repository loading, and resume creation (navigates to the new resume; sends each selected repository's id and full name; keeps one idempotency key per selection of repositories); shows error pages for repository-loading errors, a suspended app and a required reconnect, and toasts for other creation errors. An expired session is redirected to sign-in by the query client (`lib/query/query-client.ts`), not here.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | GitHub onboarding path changes.                    |
| `apps/frontend/app/components/onboarding/github/github-connect-view.tsx`                          | The first screen: what TailorCV does, the **Connect GitHub** button and a link to the Privacy page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Connect screen changes.                            |
| `apps/frontend/app/components/onboarding/github/github-resume-preview.tsx`                        | The sample repository and resume beside the connect button, with a GSAP animation that plays once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Preview content or animation changes.              |
| `apps/frontend/app/components/onboarding/github/github-repo-selection-view.tsx`                   | Owns the picks, the search (`?q=`), the limit of three and the **Create my resume** button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | GitHub repo picker behavior changes.               |
| `apps/frontend/app/components/onboarding/github/repo-list/`                                       | The scrolling list with its skeleton and empty states, and one repository as a checkbox row.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Repository list changes.                           |
| `apps/frontend/app/components/onboarding/github/repo-picks/`                                      | The picks as slots on a resume sheet, and as removable chips on phones.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Changes to how picks are shown.                    |
| `apps/frontend/app/onboarding/layout.tsx`, `app/components/onboarding/onboarding-gate.tsx`        | Server gate for every onboarding route, inside a `Suspense` boundary. Runs `requireUser`, so a signed-out user goes to sign-in. Finished users may enter, because "New resume" opens this flow for now.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Onboarding access or redirect changes.             |
| `apps/frontend/lib/auth/guards.ts`                                                                | `requireOnboardedUser` sends users without a finished resume to `/onboarding`. `requireNotOnboardedUser` does the opposite and has no caller for now. See the [auth README](../auth/README.md) for the other guards.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Onboarding gate changes.                           |
| `apps/backend/src/services/resume.service.ts`                                                     | `createResume` copies the user's profile data into a new resume, creates a `PENDING` `ResumeRepository` row per selected repository and returns the existing resume for a repeated idempotency key; `saveResumeContent` saves the generated content, marks the resume `READY` and sets `onboardingCompletedAt` in one transaction; `markResumeFailed` marks a generating resume `FAILED`; `resetFailedResume` moves a failure with a retryable reason (`SERVICE_UNAVAILABLE`, `GITHUB_REPO_ANALYSIS_FAILED`, `GITHUB_APP_SUSPENDED` or `INTERNAL_ERROR`) back to `GENERATING` and `updateResumeRepositoriesStatus` sets the status of repository rows (`ANALYZED` is what a retry reuses). `listResumesForUser` returns the user's resumes, newest first, for `GET /api/v1/resumes`. See [ADR 0001](adr/0001-copy-profile-data-into-each-resume.md), [ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md) and [ADR 0006](adr/0006-store-selected-repositories-as-rows-with-a-status.md). | Resume creation or save changes.                   |
| `apps/backend/src/services/resume-generation.service.ts`                                          | Enqueues the generation job and runs it: analysis (or the stored analysis on a retry), Gemini call, save, and the failure policy; also `retryResumeGeneration` and `getResumeGenerationProgress`, which reads the last message the job reported. When the last failure is refused GitHub access, it asks GitHub whether the app is suspended. See [ADR 0003](adr/0003-generate-resume-content-in-a-queue-worker.md), [ADR 0004](adr/0004-retry-a-failed-resume-from-its-stored-analysis.md) and [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md).                                                                                                                                                                                                                                                                                                                                                                                                                      | Generation job, retry or failure handling changes. |
| `apps/backend/src/services/analysis.service.ts`                                                   | `storeAnalyses` keeps one analysis row per user and repository; `getStoredAnalyses` rebuilds the summaries from those rows for a retry; `listAnalysesForUser` returns what the Projects page shows (see the [pipeline README](../github-analysis/pipeline/README.md)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Stored analysis changes.                           |
| `apps/backend/src/services/resume-ai.service.ts`, `resume-evidence.service.ts`                    | Gemini call with one retry for a bad reply, and the cap that keeps the evidence under 90,000 characters and marks shortened files. Prompt in `prompts/resume-content.prompt.ts` (leaves out test ratios and the candidate file list, adds the job description when the resume has one), reply schema in `schemas/resume-content.schema.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Prompt, model output or evidence size changes.     |
| `apps/backend/src/lib/resume-queue.ts`, `lib/resume-worker.ts`, `worker-runner.ts`                | The BullMQ queue, the worker process entry, its stage reports and its failed-attempt handling; Bull Board at `/admin/queues` in development (`lib/queue-board.ts`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Queue, worker or Redis changes.                    |
| `apps/backend/src/controllers/resume.controller.ts`, `utils/sse.ts`, `lib/resume-queue-events.ts` | `streamResumeController` serves `GET /api/v1/resumes/:id/stream`: the current status, stage and whether the analysis was reused, then the job's progress and the final status, as server-sent events. See [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Stream, progress message or shutdown changes.      |
| `apps/frontend/app/api/resumes/[id]/stream/route.ts`                                              | Passes the backend stream through to the browser with the user's token, and cancels the backend request when the browser disconnects.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Stream transport or header changes.                |
| `apps/frontend/lib/hooks/use-resume-stream.ts`, `lib/queries/resumes.queries.ts`                  | `useResumeStream` opens the stream, writes each `GENERATING` message into the `resumeQueries.progress(id)` cache entry and, on the final status, closes and refetches the resume. `resumeQueries.detail(id)` also refetches every 10 seconds while the resume is `GENERATING`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Live progress changes.                             |
| `apps/frontend/app/(app)/resumes/page.tsx`, `app/components/resume/list/`                         | The Resumes page: a grid of cards, each a small drawn page whose edge shows the status, and a **New resume** tile that opens `/onboarding`. `ResumeGrid` is shared by the list and its skeleton. The card menu's actions do nothing yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Resume list changes.                               |
| `apps/frontend/app/(app)/resumes/[id]/page.tsx`                                                   | Requires a signed-in user and loads the resume: a 404 calls `notFound()`, any other failure renders `PageLoadError`, and a loaded resume renders `ResumeView`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Resume page changes.                               |
| `apps/frontend/app/components/resume/`                                                            | `ResumeView` picks the screen by status: `ResumeGenerating` (`generating/`), `ResumeReady` (`ready/`) or `ResumeFailed` (a message per reason; **Try again** where the backend allows it, **Open GitHub settings** for a suspended app, **Choose other repositories** when none could be read). `ResumeFailed` renders the shared `ErrorState` inside the page, next to the navigation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Resume screen changes.                             |
| `apps/frontend/app/(app)/resumes/[id]/loading.tsx`, `not-found.tsx`                               | The logo loader shown while the server loads the resume, and the page for a resume that is missing or belongs to another account.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Resume loading or 404 changes.                     |
| `apps/frontend/app/api/resumes/[id]/route.ts`, `lib/actions/resumes.actions.ts`                   | The browser's refetch of a resume, and the Server Action behind **Try again**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Resume refetch or retry changes.                   |
| `apps/frontend/app/components/ui/global-loading.tsx`                                              | Body-level blocking loading portal with customizable status copy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Full-viewport loading-state UI changes.            |

---

## 4. Data Flow

### 4.1 Connecting GitHub

```mermaid
flowchart TD
  Open[User opens /onboarding] --> Check{GitHub connected?}
  Check -->|No| Connect[Connect screen]
  Connect --> Authorize[GitHub authorization]
  Authorize --> Callback{Backend callback: app on the personal account?}
  Callback -->|No| Install[GitHub App installation page]
  Install --> Callback
  Callback -->|/onboarding?status=connected| Picker[Repository picker]
  Callback -->|/onboarding?status=app_suspended| Suspended[Suspended app page]
  Callback -->|/onboarding?status=error| Connect
  Check -->|Yes| Picker
```

`GitHubStep` shows a toast for `connected` and `error` and removes them from the URL. It keeps `app_suspended` there and shows the suspended page, whose retry runs Connect again.

### 4.2 Creating the Resume

```mermaid
flowchart TD
  Gate[onboarding/layout.tsx gate] --> Pick[User selects up to 3 repositories]
  Pick --> Analyze[Create my resume button]
  Analyze --> Action[analyzeGithubRepos Server Action]
  Action --> Create[POST /api/v1/auth/github/analyze creates a resume]
  Create -->|id| Redirect[router.push /resumes/id]
  Create -->|error| Handle[Error page, toast, or sign-in redirect]
```

The request carries an `idempotencyKey` that the component keeps while the same repositories are selected, so a retry after a timeout returns the resume the first call created ([ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md)). It also carries `repos`, the id and full name of each selected repository (1 to 3, no repeated id), which become the resume's `ResumeRepository` rows ([ADR 0006](adr/0006-store-selected-repositories-as-rows-with-a-status.md)).

### 4.3 Resume Generation Job

```mermaid
flowchart TD
  Analyze[analyzeGithubRepos] --> Enqueue[enqueueResumeGeneration]
  Enqueue -->|Redis rejects| Failed1[FAILED SERVICE_UNAVAILABLE]
  Enqueue --> Worker[Worker runs generateResume]
  Worker --> Skip[Resume missing or not GENERATING: skip]
  Worker --> Reuse{Stored analysis for every ANALYZED repository?}
  Reuse -->|Yes| Gemini
  Reuse -->|No| Github[Refresh token and analyze repositories]
  Github -->|No connection, suspended app, no repository analyzed| Failed2[FAILED with that reason]
  Github -->|GitHub outage or rate limit, after 3 attempts| Failed4[FAILED SERVICE_UNAVAILABLE]
  Github -->|Access refused, after 3 attempts| Refused[FAILED GITHUB_APP_SUSPENDED if GitHub says so, else GITHUB_CONNECTION_REQUIRED]
  Github --> Gemini[capEvidence and Gemini call]
  Gemini -->|Gemini error or second bad reply| Failed3[FAILED SERVICE_UNAVAILABLE or INTERNAL_ERROR]
  Gemini --> Save[saveResumeContent in one transaction]
  Save --> Ready[READY and onboardingCompletedAt set]
  Save -->|Other error| Retry[Job retried up to 3 attempts, then FAILED]
```

`/resumes/{id}` shows the resume's progress, result or failure and updates without a reload (4.6). If the worker dies and no other worker takes the job, the resume stays `GENERATING`; nothing sweeps it. Repositories that could not be analyzed get the status `FAILED` on their `ResumeRepository` row, and the page names them in a warning once the resume is `READY`. After the last attempt a GitHub error is stored through `mapOctokitErrorToAppError`: an outage or rate limit as `SERVICE_UNAVAILABLE`, a refused token as `GITHUB_CONNECTION_REQUIRED` (or `GITHUB_APP_SUSPENDED` when GitHub then reports the installation suspended) and any other 4xx as `INTERNAL_ERROR` ([ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)).

### 4.4 Retrying a Failed Resume

```mermaid
flowchart TD
  Retry[POST /api/v1/resumes/:id/retry] --> Find{Resume is the user's?}
  Find -->|No| NotFound[404 NOT_FOUND]
  Find -->|Yes| Reset{FAILED with a retryable reason?}
  Reset -->|No| Conflict[409 RESUME_NOT_RETRYABLE]
  Reset -->|Yes| Generating[Resume set to GENERATING]
  Generating --> Remove[Remove the old job]
  Remove --> Add[Add a new job]
  Remove -->|Redis rejects| Failed[FAILED SERVICE_UNAVAILABLE again, 503]
  Add -->|Redis rejects| Failed
  Add --> Worker[Worker runs generateResume]
```

The retry keeps the resume id. The worker takes the stored analysis when every `ANALYZED` repository of the resume has a stored analysis, and runs the full flow otherwise ([ADR 0004](adr/0004-retry-a-failed-resume-from-its-stored-analysis.md)). The retryable reasons are `SERVICE_UNAVAILABLE`, `GITHUB_REPO_ANALYSIS_FAILED`, `GITHUB_APP_SUSPENDED` and `INTERNAL_ERROR` (`RETRYABLE_FAILURE_REASONS`, [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)); a `GITHUB_REPO_ANALYSIS_FAILED` or `GITHUB_APP_SUSPENDED` retry always runs the full flow because nothing was stored, and a suspended app fails again in the job when it is still suspended. An `INTERNAL_ERROR` retry fails the same way until its cause is fixed. The failed screen's **Try again** calls the route through a Server Action.

### 4.5 Streaming a Resume's Stages

`GET /api/v1/resumes/:id/stream` answers 404 for a resume that is not the user's, otherwise opens a server-sent event stream. Each stream attaches `progress` and `completed` listeners to the API's one `QueueEvents`, then reads the status and stage and sends them. Every message carries `status`, `stage` and `reusedAnalysis` (`ResumeStreamMessage` in `apps/backend/src/types/resume.ts`): `stage` and `reusedAnalysis` are `null` when there is no stage to send (a completed job's connect message can still carry its last stage, so read `status` first), and `status` is missing only if the resume row is gone. The worker reports `reading` (only when it analyzes repositories) and `writing` through the job's progress with status `GENERATING`, and `FAILED` after saving it; the stream forwards these for its own resume. On `completed` it reads the status from the database and sends it. A first message that would arrive after the final status or after a progress message is dropped. The stream stays open until the page closes it, except when a status read fails, which ends it; `server.ts` ends every open stream when a shutdown starts ([ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md)).

In the frontend, `GET /api/resumes/:id/stream` passes the stream through, and `useResumeStream(id)` reads it with `EventSource`. It saves each `GENERATING` message and, on any other status, closes the stream and refetches the resume. It returns `progress` (`undefined` or the last `GENERATING` message, which can be left from an earlier mount) and `isDisconnected`, which turns `true` when the route answers with an error and the browser stops reconnecting. It does not reopen after `FAILED` until the component mounts again. The progress screen uses it.

### 4.6 Resume Page

`page.tsx` loads the resume on the server and hands it to `ResumeView`, which keeps it in the `resumeQueries.detail(id)` cache. While it is `GENERATING`, the progress screen lists three steps: **Getting your repositories**, which is active until the first stage arrives and names the repositories, **Reading your code** (or **Code already read** on a retry that reused the analysis) and **Writing your resume**. If the stream disconnects, the screen says so and the 10-second refetch still delivers the result. The page renders a failed load itself instead of throwing, because in production `error.tsx` gets no status or code from a server error ([code patterns](../code-patterns.md)).

---

## 5. Component / Module Structure

```text
apps/frontend/app/components/
├── onboarding/
│   ├── onboarding-gate.tsx         # Access check used by the layout
│   └── github/                     # Connect screen, preview animation and repository picker
│       ├── github-step.tsx
│       ├── github-connect-view.tsx
│       ├── github-resume-preview.tsx
│       ├── github-repo-selection-view.tsx
│       ├── repo-list/              # List, row, skeleton and empty states
│       └── repo-picks/             # Resume sheet and phone chips
├── resume/                         # Resume page: status switch and failure
│   ├── list/                       # Resumes page: cards and skeleton
│   ├── generating/                 # Progress steps
│   └── ready/                      # Finished resume
└── ui/
    ├── error-state.tsx             # Shared error card
    ├── page-load-error.tsx         # ErrorState for a page whose data did not load
    ├── logo-loader.tsx             # Loader for the resume page
    └── global-loading.tsx          # Body-level blocking loading portal
```

---

## 6. Patterns & Conventions

### 6.1 Repository Picker

- **Rule**: `picks` is built from the selected ids, so picks keep the order they were chosen in. The slot order decides each pick's colour (`RESUME_LINE_COLORS`).
- **Rule**: Removing a pick from the sheet or the chips moves focus to the repository list, because the pressed button disappears.
- **Rule**: The empty list has two messages: no search match, and no repository shared with the GitHub App, which links to the GitHub settings.

### 6.2 Preview Animation

- **Rule**: The animation plays once per mount and only when motion is allowed. The markup is the finished card, so reduced motion needs no extra code.
- **Rule**: Register only `useGSAP` here. Importing `landing/gsap.ts` would add the landing page's scroll and drag plugins to this route.

### 6.3 Loading States

- **Rule**: Use `GlobalLoading` only while a blocking page-level prerequisite, such as the initial GitHub connection check, is unresolved.
- **Rule**: Keep repository fetching progressive by rendering the picker shell and skeleton-loading only the repository list.
- **Anti-pattern**: Do not replace structured repository loading with the full-viewport overlay after the connection is known.

---

## 7. Integration Points

> How this domain connects to other domains. Update this when dependencies change.

| Domain            | Relationship                                                                                                                                                                                                                                                                                                                                      | Key Interface                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Auth              | New users land on onboarding after registration. The connect screen and picker reuse the `.auth-card` styles and `AuthArtwork`.                                                                                                                                                                                                                   | `config.auth.afterSignUpUrl`, `app/components/auth/auth-artwork.tsx`                                                                                         |
| GitHub analysis   | GitHub loads repositories from the connected installation; **Create my resume** calls the analyze route, which creates a resume, queues its generation job and returns its id. The job runs `analyzeGithubRepositories`.                                                                                                                          | `FetchGithubReposResponse`, `CreateResumeResponse`, `POST /api/v1/auth/github/analyze`, `analyzeGithubRepositories`                                          |
| Resumes           | Analyze creates a `Resume` that owns copies of the user's profile rows and one `ResumeRepository` row per selected repository; the generation job sets their status and fills the resume's headline, summary, skill groups and projects. `/resumes/{id}` renders it.                                                                              | `createResume`, `saveResumeContent`, `GET /api/v1/resumes/:id`, `POST /api/v1/resumes/:id/retry`, [ADR 0001](adr/0001-copy-profile-data-into-each-resume.md) |
| Onboarding status | `saveResumeContent` sets `onboardingCompletedAt` when a first resume becomes `READY`, and `GET /api/v1/onboarding/status` returns it. The Resumes, Projects and Settings pages send unfinished users to `/onboarding`.                                                                                                                            | `getOnboardingStatus`, `requireOnboardedUser`, `saveResumeContent`                                                                                           |
| Resume generation | GitHub Analyze enqueues a BullMQ job that a worker process runs with Gemini. The worker reports its stage through job progress, the API streams it and `useResumeStream` reads it in the browser. See [ADR 0003](adr/0003-generate-resume-content-in-a-queue-worker.md) and [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md). | `enqueueResumeGeneration`, `generateResume`, `GET /api/v1/resumes/:id/stream`, Redis (`REDIS_URL`), `GEMINI_API_KEY`                                         |
| Legal pages       | The connect screen links to the Privacy page for what TailorCV reads.                                                                                                                                                                                                                                                                             | `ROUTES.PRIVACY`                                                                                                                                             |
| UI system         | HeroUI supplies the button, checkbox, search field and scroll shadow used by onboarding.                                                                                                                                                                                                                                                          | `@heroui/react`, `docs/architecture/ui/README.md`                                                                                                            |

---

## 8. Implementation Status

- [x] GitHub onboarding path
- [x] GitHub installation repository picker
- [x] GitHub analysis submit wired to the temporary analyze endpoint; GitHub error pages, error toasts and a `failedRepoIds` warning toast (2026-10-23, no component test; the `failedRepoIds` toast was removed on 2026-11-06)
- [x] GitHub Analyze creates a resume, copies the profile into it and redirects to `/resumes/{id}`; create-call errors map to the reconnect page, toasts or a sign-in redirect (2026-11-06, no component test, no lint or typecheck run)
- [x] Analyze retries with the same idempotency key return one resume (2026-11-07, checked by hand for the timeout retry; the concurrent-insert branch, no test, no lint or typecheck run)
- [x] Onboarding layout gate based on `onboardingCompletedAt` (2026-11-06; opened to every signed-in user on 2026-12-25, restored and opened again on 2026-12-27, so it only requires a sign-in now)
- [x] Set `onboardingCompletedAt` when a resume finishes generating (2026-11-20, in the save transaction)
- [x] Run GitHub project-structure analysis after the resume is created (2026-11-20, in the generation job)
- [x] Generate headline, summary, skill groups and projects with Gemini in a queue worker; `/resumes/{id}` renders the result (2026-11-20, failure paths checked by hand, unit tests added afterwards, no lint or typecheck run after the final refactors)
- [ ] Sweep resumes left in `GENERATING` when the worker dies (deferred: rare, a stalled job is taken by another worker)
- [x] Backend retry for a resume that failed with `SERVICE_UNAVAILABLE`: `POST /api/v1/resumes/:id/retry`, stored-analysis reuse, `Resume.analyzedRepoIds` (2026-11-26, unit tests written, manual scenarios not run, no lint or typecheck run after the final refactors)
- [x] Retry for a resume that failed with `GITHUB_REPO_ANALYSIS_FAILED`, and a GitHub outage or rate limit in the job stored as `SERVICE_UNAVAILABLE` (2026-11-28, unit tests written but not run, no lint or typecheck run)
- [x] Retry for a resume that failed with `GITHUB_APP_SUSPENDED` (2026-11-30, unit test written but not run, no lint or typecheck run)
- [x] Retry for a resume that failed with `INTERNAL_ERROR` (2026-12-01, unit test updated but not run, no lint or typecheck run)
- [x] Selected repositories stored as `ResumeRepository` rows with a status in place of `sourceRepoIds`, `analyzedRepoIds` and `failedRepoNames`; the Analyze request carries `repos`; the resume page warns about `FAILED` repositories (2026-12-09, migration applied once with `prisma migrate deploy`, tests rewritten but not run, no lint or typecheck run, no manual Analyze run)
- [x] Backend stream of a resume's status and stage as server-sent events, with stage reports from the worker (2026-12-21, controller unit tests written with mocked services, three cases `it.todo`, no lint or typecheck run; run in a browser on 2026-12-23, success path only)
- [x] Next.js stream route and `useResumeStream` hook (2026-12-23, checked by hand in a browser from `reading` to `READY`; `FAILED` not seen, no automated test)
- [x] Progress, result, failure, loading, not-found and load-error screens on `/resumes/{id}`, with **Try again** for retryable failures (2026-12-24; the load-error screen was seen with a forced backend error, the full progress flow was not tested; lint, typecheck and tests passed)
- [x] A suspended app is found after GitHub refuses a still-fresh token (2026-12-24, checked by hand before the later move to `getValidGithubConnection`; no test)
- [ ] Reconnect link and retry for `GITHUB_CONNECTION_REQUIRED`
- [x] Tests for `generateResumeContent`, `saveResumeContent` and the `generateResume` failure branches (2026-11-20, mocked Prisma and Gemini, no lint or typecheck run)
- [x] Prompt rules for maturity signals, unread and cut files, and one claim per bullet (2026-12-22, no real generation run)
- [x] `Resume.jobDescription` passed to the prompt (2026-12-22); nothing writes it yet, the "New tailored resume" flow is still to be built
- [ ] Save each bullet's evidence paths with the resume (postponed 2026-12-22: nothing would show them yet)
- [ ] Say for each bullet whether it is stated by file content or verified by structure (left out 2026-12-22; revisit with the evidence paths)
- [x] Connect screen and repository picker redesigned in the auth card, upload and manual entry removed (2026-12-25; checks recorded in the changelog, no component test)
- [x] Resume loading, progress, not-found, load-error and failed screens redesigned (2026-12-25; not tried with a real resume, no component test)
- [x] Resumes page with cards, a skeleton and its own load error (2026-12-27; rendered with sample data, not seen with real resumes, no test)
- [ ] Give "New resume" its own flow: an optional job description and already analyzed repositories. It opens `/onboarding` for now, which analyzes the repositories again
- [ ] Resume card menu actions
- [ ] Redesign the finished resume page

---

## 9. Risks & Mitigations

| Risk                                                                                  | Mitigation                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Analyze is clicked twice, or retried after a timeout, and creates two resumes.        | The request carries an idempotency key stored on the resume under a per-user unique constraint ([ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md)). A replay with the same key and different repositories returns the first resume, so the component changes the key when the selection changes. |
| A resume created before the repository rows existed has no repositories.              | The migration did not copy the old lists. Such a resume that was still `GENERATING` would fail with `GITHUB_REPO_ANALYSIS_FAILED` (not run); finished ones just show no repository warning ([ADR 0006](adr/0006-store-selected-repositories-as-rows-with-a-status.md)).                                         |
| A user who finished onboarding wants another resume.                                  | For now "New resume" opens onboarding again. It has no job description and analyzes the repositories again.                                                                                                                                                                                                     |
| A new user leaves the first resume through the navigation while it generates.         | Known: the links send them back to `/onboarding`, where they could start a second resume. Planned for 2027-01-11.                                                                                                                                                                                               |
| A generating card on the Resumes page stays on "generating" after the resume is done. | Known: the list has no live updates. It updates when the page is opened again.                                                                                                                                                                                                                                  |
| The GitHub App is suspended when the picker loads.                                    | The error page says so and offers **Try again**, which works once the user has unsuspended the app on GitHub.                                                                                                                                                                                                   |
| The worker dies or stops answering during a job.                                      | BullMQ marks the job stalled and another worker takes it (seen once, with the database unreachable). If no worker runs at all, the resume stays `GENERATING`; there is no job timeout or sweeper (sweeper deferred as rare).                                                                                    |
| The model names a repository we did not analyze, or returns a bad reply.              | Projects carry a `repoId`; name and URL come from the analyzed repository. An unknown id or a bad reply is requested once more, then the resume is `FAILED` (`SERVICE_UNAVAILABLE`).                                                                                                                            |
| A stream stays open after the final status, or the server stops with streams open.    | `useResumeStream` closes the stream on the final status and on unmount, and its listeners are removed; `server.ts` ends them when a shutdown starts. No heartbeat is sent, and idle proxy timeouts were not checked ([ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md)).                     |
| The model ignores a prompt rule and writes a claim the developer cannot defend.       | The data most likely to mislead is left out of the prompt; nothing checks the reply against the evidence.                                                                                                                                                                                                       |
| A resume's bullets cannot be traced to their sources later.                           | Accepted for now: the reply's `evidence` paths are not saved, so resumes generated before that is built will not have them.                                                                                                                                                                                     |
| GitHub access is lost but the app is not suspended.                                   | The resume is `FAILED` with `GITHUB_CONNECTION_REQUIRED`; the screen asks to reconnect but has no link, and that reason cannot be retried.                                                                                                                                                                      |
| The Gemini free tier rate-limits or the key is wrong.                                 | A 429 or overload is `SERVICE_UNAVAILABLE`; a 400, 401, 403 or 404 from Gemini is `INTERNAL_ERROR`. Both failures can be retried through the endpoint, but an `INTERNAL_ERROR` retry fails again until the cause is fixed; the failed screen's **Try again** calls it.                                          |
| GitHub is down or rate limits while the job analyzes the repositories.                | BullMQ retries the job 3 times; the last failure is stored as `SERVICE_UNAVAILABLE` and can be retried. Nothing was stored, so that retry reads GitHub again ([ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)).                                                                  |

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Architecture decisions:** [adr/](adr/)
