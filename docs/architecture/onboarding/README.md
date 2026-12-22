# Onboarding: Resume Data Capture

> Onboarding captures a user's source resume data through upload, GitHub import, or manual entry. The upload and manual-entry submit handlers are temporarily placeholders while the next analysis pipeline is rebuilt; GitHub Analyze creates a resume, queues a background job that generates its content and redirects to it. The method-selection UI currently offers GitHub import only; upload and manual entry remain implemented and reachable via their `?method=` query values but are not presented as selectable cards.

---

## 1. Core Philosophy

### 1.1 Design Pillars

| Pillar                    | Description                                                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Guided completion**     | Manual entry is a sequential flow so required fields are validated before users advance.                                   |
| **Low-clutter feedback**  | Progress UI should show where the user is without repeating equivalent percentage, count, and stepper signals.             |
| **Scratch-ready submits** | Upload and manual-entry actions keep their UI entry points but do not call backend generation until the new pipeline is designed. |

### 1.2 Key Decisions

- **Non-interactive manual stepper**: Manual-entry step labels are status indicators, not tabs, because users should not skip required validation by jumping forward.
- **Mobile-specific progress summary**: Small screens show only the current step name and compact count because the full stepper does not fit.

---

## 2. Architecture Overview

```text
app/onboarding/page.tsx
  ├─ MethodSelection
  ├─ UploadStep
  ├─ GitHubStep
  └─ ManualEntryForm
       ├─ ProgressBar
       ├─ react-hook-form + onboardingSchema
       └─ Contact/Summary/Experience/Projects/Education steps
```

---

## 3. Key Files & Entry Points

> **For AI**: When asked to work on this domain, start by reading these files.

| File                                                                             | Purpose                                                                                                                           | When to Read                                                |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `apps/frontend/app/onboarding/page.tsx`                                          | Chooses onboarding method and renders the selected onboarding path.                                                               | Any onboarding route-level change.                          |
| `apps/frontend/app/onboarding/types.ts`                                          | Defines onboarding method and manual-entry step config.                                                                           | Adding, removing, or renaming manual steps.                 |
| `apps/frontend/app/components/onboarding/manual-entry-form.tsx`                  | Coordinates manual-entry form state, validation, step transitions, and placeholder generation submit.                             | Manual-entry flow changes.                                  |
| `apps/frontend/app/components/onboarding/github/github-step.tsx`                 | Handles GitHub connection, installation-repository loading, and resume creation on Analyze (navigates to the new resume; sends each selected repository's id and full name; keeps one idempotency key per selection of repositories); shows error pages for repository-loading errors, a suspended app and a required reconnect, and toasts for other creation errors. An expired session is redirected to sign-in by the query client (`lib/query/query-client.ts`), not here.                                        | GitHub onboarding path changes.                             |
| `apps/frontend/app/onboarding/layout.tsx`                                        | Server gate for every onboarding route: calls `requireNotOnboardedUser` inside a `Suspense` boundary.                              | Onboarding access or redirect changes.                      |
| `apps/frontend/lib/auth/guards.ts`                                               | `requireNotOnboardedUser` reads the onboarding status and redirects completed users to `/resumes`; see the [auth README](../auth/README.md). | Onboarding gate changes.                                    |
| `apps/backend/src/services/resume.service.ts`                                    | `createResume` copies the user's profile data into a new resume, creates a `PENDING` `ResumeRepository` row per selected repository and returns the existing resume for a repeated idempotency key; `saveResumeContent` saves the generated content, marks the resume `READY` and sets `onboardingCompletedAt` in one transaction; `markResumeFailed` marks a generating resume `FAILED`; `resetFailedResume` moves a failure with a retryable reason (`SERVICE_UNAVAILABLE`, `GITHUB_REPO_ANALYSIS_FAILED`, `GITHUB_APP_SUSPENDED` or `INTERNAL_ERROR`) back to `GENERATING` and `updateResumeRepositoriesStatus` sets the status of repository rows (`ANALYZED` is what a retry reuses). See [ADR 0001](adr/0001-copy-profile-data-into-each-resume.md), [ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md) and [ADR 0006](adr/0006-store-selected-repositories-as-rows-with-a-status.md). | Resume creation or save changes.                            |
| `apps/backend/src/services/resume-generation.service.ts`                         | Enqueues the generation job and runs it: analysis (or the stored analysis on a retry), Gemini call, save, and the failure policy; also `retryResumeGeneration` and `getResumeGenerationStage`, which reads the stage the job reported. See [ADR 0003](adr/0003-generate-resume-content-in-a-queue-worker.md), [ADR 0004](adr/0004-retry-a-failed-resume-from-its-stored-analysis.md) and [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md). | Generation job, retry or failure handling changes.          |
| `apps/backend/src/services/analysis.service.ts`                                  | `storeAnalyses` keeps one analysis row per user and repository; `getStoredAnalyses` rebuilds the summaries from those rows for a retry. | Stored analysis changes.                                    |
| `apps/backend/src/services/resume-ai.service.ts`, `resume-evidence.service.ts`   | Gemini call with one retry for a bad reply, and the cap that keeps the evidence under 90,000 characters and marks shortened files. Prompt in `prompts/resume-content.prompt.ts` (leaves out test ratios and the candidate file list, adds the job description when the resume has one), reply schema in `schemas/resume-content.schema.ts`. | Prompt, model output or evidence size changes.              |
| `apps/backend/src/lib/resume-queue.ts`, `lib/resume-worker.ts`, `worker-runner.ts` | The BullMQ queue, the worker process entry, its stage reports and its failed-attempt handling; Bull Board at `/admin/queues` in development (`lib/queue-board.ts`). | Queue, worker or Redis changes.                             |
| `apps/backend/src/controllers/resume.controller.ts`, `utils/sse.ts`, `lib/resume-queue-events.ts` | `streamResumeController` serves `GET /api/v1/resumes/:id/stream`: the current status and stage, then the job's progress and the final status, as server-sent events. See [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md). | Stream, progress message or shutdown changes.               |
| `apps/frontend/app/api/resumes/[id]/stream/route.ts`                             | Passes the backend stream through to the browser with the user's token, and cancels the backend request when the browser disconnects. | Stream transport or header changes.                         |
| `apps/frontend/lib/hooks/use-resume-stream.ts`, `lib/queries/resumes.queries.ts` | `useResumeStream` opens the stream, writes each message into the `resumeQueries.progress(id)` cache entry and closes on the final status. No page uses it yet. | Live progress changes.                                      |
| `apps/frontend/app/(resume)/resumes/[id]/page.tsx`                               | Shows the resume status, failure reason, headline, summary, skill groups and projects, and a warning naming the `FAILED` repositories when the resume is `READY`. | Resume page changes.                                        |
| `apps/frontend/app/components/onboarding/github/github-repo-selection-view.tsx`  | Coordinates GitHub repo search query param, installation-repository count, selection limit, clear selection, and analyze handoff. | GitHub repo picker behavior changes.                        |
| `apps/frontend/app/components/onboarding/github/github-repo-*.tsx`               | Feature-local GitHub repo picker header, toolbar, card, empty-state, and action components.                                       | GitHub repo picker presentation changes.                    |
| `apps/frontend/app/components/onboarding/github/github-repo-grid-skeleton.tsx`   | Shared skeleton grid used while GitHub repositories are loading.                                                                  | GitHub repo loading-state UI changes.                       |
| `apps/frontend/app/components/ui/global-loading.tsx`                             | Body-level blocking loading portal with customizable status copy.                                                                 | Full-viewport loading-state UI changes.                     |
| `apps/frontend/app/components/onboarding/upload/upload-step.tsx`                 | Handles upload view submission and placeholder file analysis submit.                                                              | Upload onboarding path changes.                             |
| `apps/frontend/app/components/onboarding/progress-bar.tsx`                       | Non-interactive manual-entry step progress indicator.                                                                             | Manual-entry progress UI changes.                           |
| `apps/frontend/app/components/onboarding/steps/onboarding-item-section.tsx`      | Shared repeatable-item section wrapper for manual entry cards.                                                                    | Experience, projects, or education list-section UI changes. |
| `apps/frontend/app/components/onboarding/steps/technical-skills-section.tsx`     | Technical skills input and chip UI used by Projects & Skills.                                                                     | Technical skills UI changes.                                |
| `apps/frontend/app/components/onboarding/steps/date-clear-button.tsx`            | Shared DatePicker clear control for onboarding date fields.                                                                       | Resume date clear-control behavior changes.                 |
| `apps/frontend/lib/utils/resume-date.ts`                                         | Shared DatePicker parser/serializer for resume date strings.                                                                      | Resume date picker behavior changes.                        |
| `packages/shared/src/schemas/resume.ts`                                          | Single source of truth for onboarding resume validation.                                                                          | Resume data validation changes.                             |
| `apps/frontend/app/components/onboarding/steps/projects-step.test.tsx`           | Locks the projects and skills guidance, empty-state, and skill chip UI contracts.                                                 | Projects & Skills step UI changes.                          |
| `apps/frontend/app/components/onboarding/steps/project-item-content.test.tsx`    | Locks project item date and current-project checkbox behavior.                                                                    | Project item UI changes.                                    |
| `apps/frontend/app/components/onboarding/steps/experience-item-content.test.tsx` | Locks experience end-date clearing through date and current-role controls.                                                        | Experience item UI changes.                                 |
| `apps/frontend/app/components/onboarding/steps/education-step.test.tsx`          | Locks the final education empty-state UI contract.                                                                                | Education empty-state UI changes.                           |
| `apps/frontend/app/components/onboarding/steps/`                                 | Individual manual-entry form steps.                                                                                               | Field-level manual-entry changes.                           |

---

## 4. Data Flow

### 4.1 Manual Entry Flow

```mermaid
flowchart TD
  User[User fills current step] --> Next[Next button]
  Next --> Validate[Trigger current step fields]
  Validate -->|Valid| Advance[Advance to next manual step]
  Validate -->|Invalid| Focus[Focus validation error]
  Advance --> Finish[Final Education step]
  Finish --> ValidateAll[Validate full onboarding schema]
  ValidateAll --> Placeholder[Show generation placeholder toast]
```

### 4.2 GitHub Analyze Flow

```mermaid
flowchart TD
  Gate[onboarding/layout.tsx gate] --> Pick[User selects up to 3 repositories]
  Pick --> Analyze[Analyze button]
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
  Github --> Gemini[capEvidence and Gemini call]
  Gemini -->|Gemini error or second bad reply| Failed3[FAILED SERVICE_UNAVAILABLE or INTERNAL_ERROR]
  Gemini --> Save[saveResumeContent in one transaction]
  Save --> Ready[READY and onboardingCompletedAt set]
  Save -->|Other error| Retry[Job retried up to 3 attempts, then FAILED]
```

`/resumes/{id}` is a server component that loads the resume once per request and shows its status, so a resume still `GENERATING` needs a reload. If the worker dies and no other worker takes the job, the resume stays `GENERATING`; nothing sweeps it. Repositories that could not be analyzed get the status `FAILED` on their `ResumeRepository` row, and the page names them in a warning once the resume is `READY`. After the last attempt a GitHub error is stored through `mapOctokitErrorToAppError`: an outage or rate limit as `SERVICE_UNAVAILABLE`, a refused token as `GITHUB_CONNECTION_REQUIRED` and any other 4xx as `INTERNAL_ERROR` ([ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)).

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

The retry keeps the resume id. The worker takes the stored analysis when every `ANALYZED` repository of the resume has a stored analysis, and runs the full flow otherwise ([ADR 0004](adr/0004-retry-a-failed-resume-from-its-stored-analysis.md)). The retryable reasons are `SERVICE_UNAVAILABLE`, `GITHUB_REPO_ANALYSIS_FAILED`, `GITHUB_APP_SUSPENDED` and `INTERNAL_ERROR` (`RETRYABLE_FAILURE_REASONS`, [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)); a `GITHUB_REPO_ANALYSIS_FAILED` or `GITHUB_APP_SUSPENDED` retry always runs the full flow because nothing was stored, and a suspended app fails again in the job when it is still suspended. An `INTERNAL_ERROR` retry fails the same way until its cause is fixed. No UI calls the route yet.

### 4.5 Streaming a Resume's Stages

`GET /api/v1/resumes/:id/stream` answers 404 for a resume that is not the user's, otherwise opens a server-sent event stream. Each stream attaches `progress` and `completed` listeners to the API's one `QueueEvents`, then reads the status and stage and sends `{ status, stage }`. The worker reports `reading` (only when it analyzes repositories) and `writing` through the job's progress, and `{ status: 'FAILED' }` after saving `FAILED`; the stream forwards these for its own resume. On `completed` it reads the status from the database and sends `{ status }`. A first message that would arrive after the final status or after a progress message is dropped. The stream stays open until the page closes it, except when a status read fails, which ends it; `server.ts` ends every open stream when a shutdown starts ([ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md)).

In the frontend, `GET /api/resumes/:id/stream` passes the stream through, and `useResumeStream(id)` reads it with `EventSource`. A message without a status counts as `GENERATING`; the hook closes the stream on any other status. It returns `progress` (`undefined` until the first message) and `isDisconnected`, which turns `true` when the route answers with an error and the browser stops reconnecting. It does not reopen after `FAILED` until the component mounts again. No page uses the hook yet.

---

## 5. Component / Module Structure

```text
apps/frontend/app/components/
├── onboarding/
│   ├── manual-entry-form.tsx       # Manual flow orchestration
│   ├── progress-bar.tsx            # Manual step status UI
│   ├── progress-bar.test.tsx       # Progress UI contract test
│   ├── github/                     # GitHub onboarding flow views and repo picker components
│   │   ├── github-step.tsx
│   │   ├── github-connect-view.tsx
│   │   ├── github-repo-selection-view.tsx
│   │   └── github-repo-*.tsx
│   ├── upload/                     # Upload onboarding flow views
│   └── steps/                      # Manual-entry step components
└── ui/
    └── global-loading.tsx          # Body-level blocking loading portal
```

---

## 6. Patterns & Conventions

### 6.1 Manual Step Navigation

```typescript
const ok = await form.trigger(stepFields, { shouldFocus: true });
if (ok) goToNextStep();
```

- **Rule**: Validate only the current step before moving forward; validate the full schema before starting generation.
- **Anti-pattern**: Do not make progress labels clickable unless validation and backward/forward navigation rules are designed explicitly.

### 6.2 Progress UI

- **Rule**: Use one primary visual progress model per viewport: full labeled stepper on larger screens, compact current-step summary on mobile.
- **Rule**: Explain the required-field marker once at the manual-entry form level instead of repeating optional helper text under individual fields.
- **Anti-pattern**: Do not show percentage, a progress bar, and step labels together for the five-step manual form.

### 6.3 Loading States

- **Rule**: Use `GlobalLoading` only while a blocking page-level prerequisite, such as the initial GitHub connection check, is unresolved.
- **Rule**: Keep repository fetching progressive by rendering the picker shell and skeleton-loading only the repository grid.
- **Anti-pattern**: Do not replace structured repository loading with the full-viewport overlay after the connection is known.

---

## 7. Integration Points

> How this domain connects to other domains. Update this when dependencies change.

| Domain            | Relationship                                                                                                                            | Key Interface                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Auth              | New users land on onboarding after registration.                                                                                        | `config.auth.afterSignUpUrl`                                   |
| GitHub analysis   | GitHub loads repositories from the connected installation; Analyze calls the analyze route, which creates a resume, queues its generation job and returns its id. The job runs `analyzeGithubRepositories`. | `FetchGithubReposResponse`, `CreateResumeResponse`, `POST /api/v1/auth/github/analyze`, `analyzeGithubRepositories` |
| Resumes           | Analyze creates a `Resume` that owns copies of the user's profile rows and one `ResumeRepository` row per selected repository; the generation job sets their status and fills the resume's headline, summary, skill groups and projects. `/resumes/{id}` renders it. | `createResume`, `saveResumeContent`, `GET /api/v1/resumes/:id`, `POST /api/v1/resumes/:id/retry`, [ADR 0001](adr/0001-copy-profile-data-into-each-resume.md) |
| Onboarding status | The onboarding layout reads `onboardingCompletedAt` from `GET /api/v1/onboarding/status`; `saveResumeContent` sets it when a first resume becomes `READY`. | `getOnboardingStatus`, `requireNotOnboardedUser`, `saveResumeContent` |
| Resume generation | GitHub Analyze enqueues a BullMQ job that a worker process runs with Gemini; the upload and manual submit handlers are still placeholders. The worker reports its stage through job progress, the API streams it and `useResumeStream` reads it in the browser. See [ADR 0003](adr/0003-generate-resume-content-in-a-queue-worker.md) and [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md). | `enqueueResumeGeneration`, `generateResume`, `GET /api/v1/resumes/:id/stream`, Redis (`REDIS_URL`), `GEMINI_API_KEY` |
| Shared schemas    | Manual entry validates against the shared onboarding form schema.                                                                       | `onboardingSchema`, `OnboardingFormInput`                      |
| UI system         | HeroUI supplies form, date, modal, chip, and Checkbox primitives used by onboarding.                                                    | `@heroui/react`, `docs/architecture/ui/README.md`              |

---

## 8. Implementation Status

### Phase 1: Manual Entry

- [x] Sequential manual-entry form
- [x] Per-step validation before advancing
- [x] Compact non-interactive progress indicator
- [x] Generation submit temporarily reset to placeholder
- [ ] Optional future review screen before generation

### Phase 2: Alternative Inputs

- [x] Upload onboarding path
- [x] GitHub onboarding path
- [x] Upload analysis submit temporarily reset to placeholder
- [x] GitHub installation repository picker
- [x] GitHub analysis submit wired to the temporary analyze endpoint; GitHub error pages, error toasts and a `failedRepoIds` warning toast (2026-10-23, no component test; the `failedRepoIds` toast was removed on 2026-11-06)
- [x] GitHub Analyze creates a resume, copies the profile into it and redirects to `/resumes/{id}`; create-call errors map to the reconnect page, toasts or a sign-in redirect (2026-11-06, no component test, no lint or typecheck run)
- [x] Analyze retries with the same idempotency key return one resume (2026-11-07, checked by hand for the timeout retry; the concurrent-insert branch, no test, no lint or typecheck run)
- [x] Onboarding layout gate based on `onboardingCompletedAt` (2026-11-06)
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
- [ ] Progress screen on `/resumes/{id}` that uses `useResumeStream`
- [ ] Retry button and user-facing messages for a `FAILED` resume, and a retry for `GITHUB_CONNECTION_REQUIRED`
- [x] Tests for `generateResumeContent`, `saveResumeContent` and the `generateResume` failure branches (2026-11-20, mocked Prisma and Gemini, no lint or typecheck run)
- [x] Prompt rules for maturity signals, unread and cut files, and one claim per bullet (2026-12-22, no real generation run)
- [x] `Resume.jobDescription` passed to the prompt (2026-12-22); nothing writes it yet, the "New tailored resume" flow is still to be built
- [ ] Save each bullet's evidence paths with the resume (postponed 2026-12-22: nothing would show them yet)
- [ ] Say for each bullet whether it is stated by file content or verified by structure (left out 2026-12-22; revisit with the evidence paths)

---

## 9. Risks & Mitigations

| Risk                                                | Mitigation                                                                                   |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Users interpret the stepper as clickable tabs.      | Keep step labels visually status-like and do not render buttons/links.                       |
| Mobile progress UI becomes cramped.                 | Hide the full stepper on small screens and show a compact current-step summary.              |
| Required data is skipped before generation.         | Trigger step-level validation before advancing and full schema validation before submitting. |
| Placeholder submits look like completed generation. | Use explicit not-implemented toasts until the new generation pipeline exists.                |
| Analyze is clicked twice, or retried after a timeout, and creates two resumes. | The request carries an idempotency key stored on the resume under a per-user unique constraint ([ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md)). A replay with the same key and different repositories returns the first resume, so the component changes the key when the selection changes. |
| A resume created before the repository rows existed has no repositories. | The migration did not copy the old lists. Such a resume that was still `GENERATING` would fail with `GITHUB_REPO_ANALYSIS_FAILED` (not run); finished ones just show no repository warning ([ADR 0006](adr/0006-store-selected-repositories-as-rows-with-a-status.md)). |
| The onboarding status cannot be read.               | The layout gate throws (a 401 redirects to sign-in), so `app/error.tsx` renders instead of letting the user through. |
| The worker dies or stops answering during a job.    | BullMQ marks the job stalled and another worker takes it (seen once, with the database unreachable). If no worker runs at all, the resume stays `GENERATING`; there is no job timeout or sweeper (sweeper deferred as rare). |
| The model names a repository we did not analyze, or returns a bad reply. | Projects carry a `repoId`; name and URL come from the analyzed repository. An unknown id or a bad reply is requested once more, then the resume is `FAILED` (`SERVICE_UNAVAILABLE`). |
| A stream stays open after the final status, or the server stops with streams open. | `useResumeStream` closes the stream on the final status and on unmount, and its listeners are removed; `server.ts` ends them when a shutdown starts. No heartbeat is sent, and idle proxy timeouts were not checked ([ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md)). |
| The model ignores a prompt rule and writes a claim the developer cannot defend. | The data most likely to mislead is left out of the prompt; nothing checks the reply against the evidence. |
| A resume's bullets cannot be traced to their sources later. | Accepted for now: the reply's `evidence` paths are not saved, so resumes generated before that is built will not have them. |
| The Gemini free tier rate-limits or the key is wrong. | A 429 or overload is `SERVICE_UNAVAILABLE`; a 400, 401, 403 or 404 from Gemini is `INTERNAL_ERROR`. Both failures can be retried through the endpoint, but an `INTERNAL_ERROR` retry fails again until the cause is fixed; there is no button for it yet. |
| GitHub is down or rate limits while the job analyzes the repositories. | BullMQ retries the job 3 times; the last failure is stored as `SERVICE_UNAVAILABLE` and can be retried. Nothing was stored, so that retry reads GitHub again ([ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md)). |

---

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Architecture decisions:** [adr/](adr/)
