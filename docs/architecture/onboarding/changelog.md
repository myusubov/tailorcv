# Onboarding Changelog

> Chronological implementation history for Onboarding. Add new entries at the top.

---

Older history: [changelog-archive-2026-h2.md](changelog-archive-2026-h2.md) (from July 2026), [changelog-archive-2026-h1.md](changelog-archive-2026-h1.md) (January-June 2026).

## 2026-12-31

### Edit Headline, Summary and Skill Groups (Backend)

- **Problem:** A generated resume could be read but not changed, and the resume page needs to save edits.
- **Solution:**
  1. **Resume fields — `apps/backend/src/routes/resume.router.ts`, `resume.service.ts`, `packages/shared/src/schemas/resume.ts`**: `PATCH /api/v1/resumes/:id` also takes `headline` and `summary`, which need a `READY` resume. The name can still change in any status. An empty value is stored as `null`.
  2. **Skill groups — `resume-skills.router.ts`, `resume-skills.controller.ts`, `resume-skills.service.ts`**: A nested router adds `POST /api/v1/resumes/:id/skills`, `PATCH` and `DELETE` on `/skills/:skillGroupId`, and `PUT /skills/order`.
  3. **Locking — `resume-skills.service.ts`**: Every skill group write first updates the resume row, which checks the owner and status and holds back other writes to that resume ([ADR 0008](adr/0008-lock-the-resume-row-before-writing-its-sections.md)).
  4. **Order — `resume-skills.service.ts`**: Reordering takes every group id and answers 409 when the list does not match the resume's groups ([ADR 0009](adr/0009-reorder-a-section-by-sending-every-id.md)).
  5. **Read — `resume.service.ts`**: `GET /api/v1/resumes/:id` also returns the contact, experiences, educations, certifications and languages.
- **Outcome:** Unit tests with mocked Prisma cover the skill group services. No test covers the headline and summary edit, no new endpoint was called against a real database and no screen uses them yet.

## 2026-12-29

### Rename, Delete and Duplicate From a Resume Card

- **Problem:** The card menu showed actions that did nothing.
- **Solution:**
  1. **Routes — `apps/backend/src/routes/resume.router.ts`, `resume.controller.ts`, `resume.service.ts`**: `PATCH /api/v1/resumes/:id` changes the name, `DELETE` removes the resume for good and `POST /api/v1/resumes/:id/duplicate` copies it. All three filter by the user's id and answer 404 for any other resume.
  2. **Copying — `resume.service.ts`**: Only a `READY` resume can be copied, from its own rows and not from the profile. The copy's name ends in "(copy)". `createOnce` now handles a repeated idempotency key for both creating and copying ([ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md)).
  3. **One name rule — `packages/shared/src/schemas/resume.ts`**: The rename form and the route check the name with the same schema.
  4. **Writes — `lib/actions/resumes.actions.ts`, `lib/queries/resumes.queries.ts`**: Rename and delete change the list before the server answers and roll back on an error. Duplicate waits for the server and shows a progress toast.
  5. **Screens — `apps/frontend/app/components/resume/list/`**: A rename dialog and a delete confirmation, each showing which resume it is about. Duplicate has no dialog.
- **Outcome:** No lint, typecheck or tests were run. An earlier version of rename and delete was tried by hand and deployed to dev; the later changes were not built, and Duplicate's menu item is not recorded as tried. **Download PDF** still does nothing.

## 2026-12-27

### Resumes Page Lists the User's Resumes

- **Problem:** `/resumes` was empty, and the single resume page had no navigation.
- **Solution:**
  1. **Backend — `apps/backend/src/services/resume.service.ts`, `resume.controller.ts`, `resume.router.ts`**: `GET /api/v1/resumes` returns the user's resumes, newest first, with only the fields a card needs.
  2. **Frontend reads — `lib/data/resumes.ts`, `app/api/resumes/route.ts`, `lib/queries/resumes.queries.ts`**: `resumeQueries.list()` starts from the server's copy and counts as fresh for 10 seconds. Retrying a resume also refetches the list.
  3. **Page — `apps/frontend/app/components/resume/list/`**: Cards that look like a small page, with an edge that is stitched when ready and torn when failed. The skeleton shares the grid, so nothing moves when the cards arrive.
  4. **Single resume — `apps/frontend/app/(app)/resumes/[id]/`**: Moved from `(resume)/`, so it has the navigation. Its errors sit in the page instead of covering the window.
- **Outcome:** Checked with sample data in light and dark mode and at phone width, not with real resumes. The card menu's actions do nothing yet. No test covers the list.

### Onboarding Open to Finished Users Again

- **Decision:** "New resume" reuses onboarding until it has its own flow.
- **Problem:** A finished user had no way to create another resume.
- **Solution:**
  1. **Gate — `apps/frontend/app/components/onboarding/onboarding-gate.tsx`**: Calls `requireUser` instead of `requireNotOnboardedUser`.
  2. **Links — `new-resume-tile.tsx`, `app-nav/sidebar.tsx`**: "New resume" and "New tailored resume" open `/onboarding`.
- **Outcome:** Creating a second resume this way was not tried. This replaces the entry below.

### Onboarding Closed Again to Users Who Finished It

- **Problem:** Onboarding was open to everyone only because `/resumes` had no page.
- **Solution:**
  1. **Gate — `apps/frontend/app/components/onboarding/onboarding-gate.tsx`**: Calls `requireNotOnboardedUser` again, which sends a user with a finished resume to `/resumes`.
- **Outcome:** Not exercised in a browser. Until "New tailored resume" is built, a finished user cannot create another resume, and **Choose other repositories** on a failed resume sends them to the empty `/resumes`. A user whose first resume failed still reaches the picker.

## 2026-12-25

### Resume Loading, Progress and Error Screens Redesigned

- **Decision:** The progress screen shows three steps instead of two stages, because before the first stage arrives the page looked as if reading had already started.
- **Problem:** These screens still had the plain first look, next to redesigned auth and onboarding pages.
- **Solution:**
  1. **Loading — `apps/frontend/app/(resume)/resumes/[id]/loading.tsx`**: The logo draws itself above "Loading your resume", in place of the skeleton. It stays hidden for the first 300 ms so fast loads don't flash.
  2. **Progress — `apps/frontend/app/components/resume/generating/`**: One list with **Getting your repositories**, **Reading your code** and **Writing your resume**. The first step lists the repositories and is active until a stage arrives. A retry that reuses the analysis shows **Code already read**.
  3. **Errors — `not-found.tsx`, `resume-load-error.tsx`, `resume-failed.tsx`**: All use `ErrorState`, each with its own picture. The messages, buttons and retry rules of the failed screen did not change.
  4. **Parts — `apps/frontend/app/components/resume/ready/`, `onboarding/github/repo-list/`, `onboarding/github/repo-picks/`, `onboarding-gate.tsx`**: Every component has its own file; see the [UI changelog](../ui/changelog.md).
- **Outcome:** The progress and failed screens were checked in temporary pages in light mode, dark mode and at phone width, not with a real resume. Lint, typecheck and unit tests passed. No component test covers these screens.

### Repository Picker Redesigned Around Three Slots

- **Problem:** The picker was a full-width grid of cards with stars and forks that are mostly zero on personal projects, and an account with no shared repository saw "No repositories match your search."
- **Solution:**
  1. **Layout — `apps/frontend/app/components/onboarding/github/github-repo-selection-view.tsx`**: One auth-style card with the title, search, a scrolling list and **Create my resume**. It hands the picked repositories themselves to `github-step.tsx`, which no longer looks them up again.
  2. **List — `github-repo-list.tsx`, `github-repo-row.tsx`**: Full-width checkbox rows, a list skeleton, and separate messages for no match and no shared repository.
  3. **Picks — `github-repo-picks.tsx`**: A resume sheet with three slots, and removable chips on phones.
  4. **Order — see the [pipeline changelog](../github-analysis/pipeline/changelog.md)**: Repositories arrive most recently pushed first, and "Updated" shows `pushed_at`.
  5. **Removed**: `github-repo-card.tsx`, `github-repo-grid-skeleton.tsx` and the five `github-repo-selection-*` parts of the old view.
- **Outcome:** Picking, the limit, removing, search and the submitted ids were checked in a temporary page with sample repositories, before the picks were passed as whole repositories. Lint, typecheck and unit tests passed. No component test covers the picker.

### Connect Screen Redesigned, With an Animated Preview

- **Decision:** GitHub is the only onboarding path. Upload and manual entry are deleted instead of kept dormant, because they will not return for a long time and would be redesigned.
- **Problem:** The first screen offered a method choice with one method, and its text promised commits and pull requests, which TailorCV does not read.
- **Solution:**
  1. **Screen — `apps/frontend/app/components/onboarding/github/github-connect-view.tsx`**: The auth card with one **Connect GitHub** button and a link to the Privacy page.
  2. **Preview — `github-resume-preview.tsx`**: A sample repository becomes resume lines. A GSAP timeline drops each file's dot through the badge and draws its line, once.
  3. **Route — `apps/frontend/app/onboarding/page.tsx`**: Renders `GitHubStep` directly. The `?method=` value is gone from the page, the backend callback redirects and `resume-failed.tsx`.
  4. **Removed**: `method-selection.tsx`, `manual-entry-form.tsx`, `progress-bar.tsx`, `step-header.tsx`, `steps/`, `upload/`, their tests, `app/onboarding/types.ts` and the helpers only they used, such as `ReorderableItem`, `ArrayInput` and `lib/utils/resume-date.ts`.
- **Outcome:** The animation was checked frame by frame in a temporary page on desktop, and its end state at 360 pixels wide, in dark mode and with reduced motion. The real page was not checked signed in. The unused PDF template and three packages were removed too; see the [dependency changelog](../dependency-management/changelog.md).

### Onboarding Open to Users Who Finished It

- **Problem:** A finished user was redirected to `/resumes`, which has no page yet, so they got a 404 and could not reach onboarding again.
- **Solution:**
  1. **Gate — `apps/frontend/app/onboarding/layout.tsx`**: Calls `requireUser` instead of `requireNotOnboardedUser`.
- **Outcome:** Temporary, until `/resumes` exists. **Choose other repositories** on a failed resume now reaches the picker for these users too.

## 2026-12-24

### Retry Button Matches the Server, and Shutdown Waits for Failed Jobs

- **Problem:** The failed screen offered **Try again** for reasons the server refuses, and a worker restart during the suspension check could leave a resume `GENERATING`.
- **Solution:**
  1. **Retry list — `packages/shared/src/types/resume.ts`**: `RETRYABLE_FAILURE_REASONS` is read by `services/resume.service.ts` and `resume-failed.tsx`; any other unlisted reason shows "This resume can’t be retried."
  2. **Shutdown — `apps/backend/src/lib/resume-worker.ts`**: the worker pauses, waits for unfinished failure handling, then closes.
- **Outcome:** Lint, typecheck and tests passed. No test covers the shutdown wait, and it was not tried with a real restart. A crashed or force-killed worker can still leave a resume `GENERATING`.

### Resume Page Shows Progress, Result and Failure

- **Decision:** The server page hands the resume to a client view that picks a screen by status, and renders a failed load itself instead of throwing it to `error.tsx`, which gets no status or code from a server error in production.
- **Problem:** The page printed the stored fields once per request, with no progress, no retry and one plain line for a failed load.
- **Solution:**
  1. **Page — `apps/frontend/app/(resume)/resumes/[id]/page.tsx`, `loading.tsx`, `not-found.tsx`**: a skeleton while loading, `notFound()` for a 404 and `ResumeLoadError` with **Try Again** for any other failure.
  2. **Screens — `apps/frontend/app/components/resume/`**: progress, result and failure screens in a shared `ResumePageMain`.
  3. **Live data — `lib/queries/resumes.queries.ts`, `lib/hooks/use-resume-stream.ts`, `app/api/resumes/[id]/route.ts`**: the resume query refetches every 10 seconds while generating, and the hook refetches it on the final status.
  4. **Retry — `lib/actions/resumes.actions.ts`**: **Try again** calls the retry route and drops the old progress message.
  5. **Stage reports — backend `lib/resume-worker.ts`, `controllers/resume.controller.ts`, `services/resume-generation.service.ts`**: messages carry `reusedAnalysis`; `getResumeGenerationStage` became `getResumeGenerationProgress`.
  6. **API — `services/resume.service.ts`, `schemas/resume.schema.ts`**: the response leaves out `userId` and `idempotencyKey`, and a malformed id gives 404 like an unknown one.
  7. **Tests — `controllers/resume.controller.test.ts`**: updated for the new message and function name.
- **Outcome:** A user can follow generation, read the result and retry a failure. The load-error screen was seen with a forced error; the full progress flow was not tested. Lint, typecheck and tests passed. `GITHUB_CONNECTION_REQUIRED` still has no reconnect link, and **Choose other repositories** redirects users who finished onboarding.

### Suspended App Found After a Refused Request

- **Decision:** When a job's last failure is refused access, ask GitHub whether the installation is suspended instead of matching the error message; see the update in [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md).
- **Problem:** An app suspended while the stored token was still fresh failed as `GITHUB_CONNECTION_REQUIRED`, so the user was told to reconnect.
- **Solution:**
  1. **Failure — `apps/backend/src/services/resume-generation.service.ts`**: `failResumeGeneration` stores `GITHUB_APP_SUSPENDED` when GitHub says so; a check that fails keeps the old reason.
  2. **Token — `apps/backend/src/services/github.service.ts`, `middleware/github-auth.ts`**: `isInstallationSuspended` is shared, and `getValidGithubConnection` replaces `getValidInstallationToken`.
- **Outcome:** Checked by hand with a suspended app before the later refactor. The fakes in `resume-generation.service.test.ts` were updated, and lint, typecheck and tests passed. No test covers the new suspension check.

## 2026-12-23

### Every Stream Message Carries Status and Stage

- **Decision:** The server sends both fields in every message, so the browser saves a message as it is; see the update in [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md).
- **Problem:** Stage reports had no status and final messages had no stage, so the hook had to fill in the missing field.
- **Solution:**
  1. **Type — `apps/backend/src/types/resume.ts`**: `ResumeStreamMessage`, checked with `satisfies` in `lib/resume-worker.ts` and `controllers/resume.controller.ts`.
  2. **No stage — `services/resume-generation.service.ts`**: `getResumeGenerationStage` returns `null` instead of `undefined`, which JSON would drop from the message.
  3. **Browser — `apps/frontend/lib/hooks/use-resume-stream.ts`, `lib/types/resumes.ts`**: the status fallback and the optional-field message type are removed.
  4. **Tests — `controllers/resume.controller.test.ts`**: expected messages include `stage`.
- **Outcome:** A worker still running the old code sends a stage without a status, which the new hook treats as final, so it must be restarted with the frontend.

### Resume Stream Reaches the Browser

- **Decision:** A Next.js route passes the backend stream through, and a hook writes its messages into the React Query cache; see [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md).
- **Problem:** The backend streamed a resume's stages, but the browser could not read them: `EventSource` cannot send the authorization header the backend needs.
- **Solution:**
  1. **Route — `apps/frontend/app/api/resumes/[id]/stream/route.ts`**: calls the backend with the user's token and returns the open response body. The request's signal cancels the backend call when the browser disconnects.
  2. **Hook — `apps/frontend/lib/hooks/use-resume-stream.ts`**: opens the stream, saves each message under `resumeQueries.progress(id)` and closes on a status other than `GENERATING`.
  3. **Cache entry — `apps/frontend/lib/queries/resumes.queries.ts`**: `progress(id)` never fetches by itself.
- **Outcome:** A component can show live stages with `useResumeStream(id)`. Checked by hand from `reading` to `READY`; a `FAILED` stream was not seen and there is no automated test. The progress screen is not built yet.

## 2026-12-22

### Job Description Passed to the Resume Prompt

- **Decision:** The generation job passes `Resume.jobDescription` to the prompt, which puts it in a `<job_description>` block outside `<evidence>`, so it decides what comes first and is never a source of claims.
- **Problem:** The model only saw the repositories, so it could not order a resume for a specific job, and the column was unused.
- **Solution:**
  1. **Read — `apps/backend/src/services/resume.service.ts`, `resume-generation.service.ts`**: `getResumeByIdForWorker` selects `jobDescription` and `generateResume` passes it on.
  2. **Prompt — `types/resume-content.ts`, `services/resume-ai.service.ts`, `prompts/resume-content.prompt.ts`**: `GenerateResumeContentInput` takes an optional `jobDescription`; without one no block is added. The instructions say to order summary, skills and projects by relevance, take no skill or claim from the block, ignore instructions written in it and not copy its wording.
- **Outcome:** Nothing writes `jobDescription` yet; the "New tailored resume" flow is still to be built. The evidence size cap does not count it. No real generation was run.

### Resume Claims Limited to What the Model Was Given

- **Decision:** The model says what code does only from code it was sent, or from a sent doc that describes it as built. Data that invites a false claim is left out of the prompt rather than only warned about.
- **Problem:** A test-to-source file ratio could be written as test coverage, a candidate path without content could be claimed from its name, and a file shortened to 4,000 characters looked complete.
- **Solution:**
  1. **Left out — `apps/backend/src/prompts/resume-content.prompt.ts`**: the builder drops every `ratio` key and `candidateFilesToInspect` from `<analysis>`. The test and source file counts stay.
  2. **Cut files — `packages/shared/src/types/github-analysis.ts`, `services/resume-evidence.service.ts`**: `capEvidence` sets `CandidateFileContent.isCut`, and the builder writes `cut="true"` on those files.
  3. **Instructions**: rules for each maturity signal, for docs and paths, for cut files, and one claim per bullet in at most 25 words. The length is not enforced by the reply schema, because one long bullet would fail the whole resume.
  4. **Tests — `test-utils/analyzed-repository.ts`, `prompts/resume-content.prompt.test.ts`, `services/resume-ai.service.test.ts`, `services/resume-evidence.service.test.ts`**: the two copies of `makeRepo` became one shared helper; new cases cover the omitted data and the cut flag.
- **Outcome:** Whether the model follows the instructions was not checked: no real generation was run. Bullet evidence paths are still not saved, and bullets do not say whether they were stated by a file or verified by structure.

## 2026-12-21

### Resume Stages Streamed Over Server-Sent Events

- **Decision:** The API streams a resume's status and stage over server-sent events, fed by the generation queue's events; see [ADR 0007](adr/0007-stream-resume-stages-over-server-sent-events.md).
- **Problem:** `/resumes/{id}` loads the resume once, so a `GENERATING` resume needs a reload to show its end, and nothing says what the job is doing.
- **Solution:**
  1. **Route — `apps/backend/src/routes/resume.router.ts`, `controllers/resume.controller.ts`**: `GET /:id/stream` runs `requireClerkAuth`, `validateParams` and `streamResumeController`. It answers 404 for a resume that is not the user's, returns without opening when the page already closed, then opens the stream and attaches `progress` and `completed` listeners before reading the status and stage together. The first message is `{ status, stage }` (`stage` is `null` when only its read failed; a failed status read is logged and ends the stream). Progress data of this resume's job is forwarded as it is; `completed` reads the status again and sends `{ status }`. A `finished` flag and a `sentProgress` flag drop a first message that would arrive after the final status or a progress message, and closing the page removes both listeners.
  2. **Helpers — `apps/backend/src/utils/sse.ts`**: `openSseStream` writes the event-stream headers and keeps the response in `openStreams` until it closes; `sendSseMessage` writes one `data:` event.
  3. **Queue events — `apps/backend/src/lib/resume-queue-events.ts`, `server.ts`**: one `QueueEvents` for the whole API, shared by every stream. On a shutdown signal `server.ts` ends every response in `openStreams`, because streams never end on their own and `server.close` would wait for them; other requests finish on their own.
  4. **Stages — `lib/resume-worker.ts`, `services/resume-generation.service.ts`, `services/resume.service.ts`, `types/resume.ts`**: `generateResume` takes `{ resumeId, reportStage }`; the worker's `reportStage` calls `job.updateProgress({ stage })` and only logs a failure. The job reports `reading` when it analyzes repositories (not when it reuses a stored analysis) and `writing` before the Gemini call. The `failed` handler is now async: after saving `FAILED` it reports `{ status: 'FAILED' }` through progress, because BullMQ's `failed` event fires before the status is saved. `getResumeGenerationStage` reads the stage from the job's progress and `getResumeStatusForUser` selects only the status.
  5. **Tests — `apps/backend/src/controllers/resume.controller.test.ts`**: mocked services and queue events cover the 404, the closed page, the order of listening and reading, the first message and its failures, progress and completion for this and another resume, the case where the job completes while the first reads are pending, and listener removal.
- **Outcome:** A run of the controller tests passed earlier on 2026-12-21, but the file was edited afterwards and not rerun. No lint or typecheck was run, no test covers the worker's progress reports, and nothing ran against a real Redis or a browser. Three cases are `it.todo`. No heartbeat is sent, and no Next.js route or page consumes the stream yet.

## 2026-12-09

### Selected Repositories Stored as Rows With a Status

- **Decision:** Each selected repository is a `ResumeRepository` row with a status, in place of three list columns on the resume; see [ADR 0006](adr/0006-store-selected-repositories-as-rows-with-a-status.md).
- **Problem:** A resume kept its repositories in `sourceRepoIds`, `analyzedRepoIds` and `failedRepoNames`, so one repository's id, name and state were spread over three arrays, and its name existed only after it failed. The resume page needs the names and a warning that names the failed repositories.
- **Solution:**
  1. **Schema — `apps/backend/prisma/schema.prisma`, migration `20261209085948_add_resume_repositories`**: `ResumeRepository` (`githubRepoId`, `repoFullName`, `status` of the new `ResumeRepositoryStatus`), unique on `(resumeId, githubRepoId)` and deleted with the resume. The migration drops the three list columns and their data; nothing is copied.
  2. **Request — `apps/backend/src/schemas/github.schema.ts`, `controllers/github.controller.ts`, `apps/frontend/lib/types/github.ts`, `app/components/onboarding/github/github-step.tsx`**: the body carries `repos: [{ id, fullName }]` (1 to 3, no repeated id) in place of `repoIds`. The component looks each name up in the loaded repository list and shows a toast instead of sending when one is missing.
  3. **Create — `apps/backend/src/services/resume.service.ts`, `types/resume.ts`**: `createResume` takes `repos` and creates a `PENDING` row per repository in the same write, skipping duplicates.
  4. **Job — `apps/backend/src/services/resume-generation.service.ts`**: `updateResumeRepositoriesStatus` replaces `saveFailedRepoNames` and `saveAnalyzedRepoIds`: `FAILED` for `failedRepoIds`, then `ANALYZED` after `storeAnalyses`. `loadStoredAnalysis` reads the `ANALYZED` rows, and the all-failed check compares `failedRepoIds` with the row count. The worker read selects only `githubRepoId` and `status`.
  5. **Read and page — `resume.service.ts` (`getResumeForUser`), `apps/frontend/lib/types/resumes.ts`, `app/(resume)/resumes/[id]/page.tsx`**: the resume response includes `repositories` ordered by `repoFullName`, replacing `failedRepoNames` in the frontend type, and the page lists the `FAILED` ones in a warning when the resume is `READY`.
  6. **Tests — `resume.service.test.ts`, `resume-generation.service.test.ts`**: rewritten for the new function and the rows-based reuse, including a retry with one `ANALYZED` and one `FAILED` row.
- **Outcome:** The migration was applied once with `prisma migrate deploy` to the database in `apps/backend/.env`. The tests were rewritten against mocked Prisma and not run, no lint or typecheck was run, and Analyze was not clicked. The `GENERATING` guard of the replaced writers is gone, repository names from the browser are not verified, and a resume created before this change has no rows.

### Unused Streaming Helpers Removed

- **Decision:** Delete the streaming helpers that no route used, instead of keeping them for a job-progress endpoint.
- **Problem:** `CLAUDE.md` kept a pattern for helpers left over from the AI chat removed on 2026-10-27. At HEAD only those helpers used `redisSubscriber`, a second Redis connection that never subscribed, and `@microsoft/fetch-event-source`.
- **Solution:**
  1. **Backend — `apps/backend/src/utils/ai-stream-sse.ts`, `lib/redis.ts`, `server.ts`**: the file is deleted, and `redisSubscriber` is removed along with its connect and quit calls.
  2. **Frontend — `apps/frontend/lib/hooks/use-stream.ts`, `lib/http/define-stream.ts`, `lib/api/client.ts`, `package.json`, root `package-lock.json`**: both files are deleted, `backendStream` is removed, and the `@microsoft/fetch-event-source` dependency goes.
  3. **Guidance — `CLAUDE.md`**: the "SSE Streaming" pattern and the two utility rows are removed.
- **Outcome:** A search of `apps` and `packages` source finds no remaining reference; only the build output `apps/backend/dist` still has the old declaration files. Nothing was typechecked, built or tested after the deletions. The `CLAUDE.md` rule against `useState` for streamed data stays. No job-progress endpoint exists.

## 2026-12-01

### Retry for INTERNAL_ERROR

- **Decision:** `INTERNAL_ERROR` joins the retryable reasons; the job needed no change. See the 2026-12-01 note in [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md).
- **Problem:** A resume that failed with `INTERNAL_ERROR` (a Gemini 400, 401, 403 or 404, an Octokit 4xx that is not a rate limit or a refused token, or an unrecognized error) got 409. The cause is on our side and usually permanent, but the user should be able to retry once it is fixed, without starting over.
- **Solution:**
  1. **Gate — `apps/backend/src/services/resume.service.ts`**: `INTERNAL_ERROR` added to `RETRYABLE_FAILURE_REASONS`. After a Gemini failure the analysis is stored, so the retry reuses it; after the other causes nothing was stored, so it runs the full flow.
  2. **Tests — `apps/backend/src/services/resume.service.test.ts`**: the `resetFailedResume` query test expects the four-reason list.
- **Outcome:** The unit test was written against mocked Prisma and not run, and no lint or typecheck was run. A retry fails the same way until the cause is fixed, and there is no retry limit. There is still no retry button or failure message on the resume page, and `GITHUB_CONNECTION_REQUIRED` still gets 409.

## 2026-11-30

### Retry for GITHUB_APP_SUSPENDED

- **Decision:** `GITHUB_APP_SUSPENDED` joins the retryable reasons; the job needed no change. See the 2026-11-30 note in [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md).
- **Problem:** A resume that failed because the GitHub app was suspended got 409 although the account owner can unsuspend the app and the user can then retry.
- **Solution:**
  1. **Gate — `apps/backend/src/services/resume.service.ts`**: `GITHUB_APP_SUSPENDED` added to `RETRYABLE_FAILURE_REASONS`. The job already stores that reason, and a retry runs the full flow because nothing was analyzed. The suspended check in `getValidInstallationToken` saves no token when it fails, so the stored token stays stale and the next retry runs the check again.
  2. **Tests — `apps/backend/src/services/resume.service.test.ts`**: the `resetFailedResume` query test expects the three-reason list.
- **Outcome:** The unit test was written against mocked Prisma and not run, and no lint or typecheck was run. A retry still skips the check if a fresh token was saved after the owner unsuspended the app and the app was suspended again within the token's life; this was not verified. There is still no retry button or failure message on the resume page, and `GITHUB_CONNECTION_REQUIRED` and `INTERNAL_ERROR` still get 409.

## 2026-11-28

### Retry for GITHUB_REPO_ANALYSIS_FAILED and GitHub Errors in the Job

- **Decision:** The retry endpoint accepts a list of failure reasons, and a GitHub outage or rate limit in the job is stored as `SERVICE_UNAVAILABLE`; see [ADR 0005](adr/0005-retryable-failure-reasons-and-github-errors-in-the-job.md).
- **Problem:** A resume that failed with `GITHUB_REPO_ANALYSIS_FAILED` got 409 although the user can fix the cause, for example by sharing the repository with the app again. The worker also stored a raw Octokit `RequestError` as `INTERNAL_ERROR`, because `mapOctokitErrorToAppError` ran only in the Express error handler, so a GitHub outage or rate limit during analysis ended as a failure no retry accepts.
- **Solution:**
  1. **Gate — `apps/backend/src/services/resume.service.ts`**: `RETRYABLE_FAILURE_REASONS` (`SERVICE_UNAVAILABLE`, `GITHUB_REPO_ANALYSIS_FAILED`); `resetFailedResume` filters `failureReason` with `in` on it. Any other reason still gets 409 `RESUME_NOT_RETRYABLE`.
  2. **Failure reason — `apps/backend/src/services/resume-generation.service.ts`**: `getFailureReason` passes a `RequestError` through `mapOctokitErrorToAppError`. `GITHUB_API_ERROR` and `RATE_LIMIT_EXCEEDED` become `SERVICE_UNAVAILABLE`; `GITHUB_CONNECTION_REQUIRED` and `INTERNAL_ERROR` are stored as returned. `generateResume` is unchanged: a `GITHUB_REPO_ANALYSIS_FAILED` retry runs the full flow because `analyzedRepoIds` is empty when every repository failed.
  3. **Tests — `apps/backend/src/services/resume.service.test.ts`, `resume-generation.service.test.ts`**: the `resetFailedResume` query test expects the two-reason list; `failResumeGeneration` has three `RequestError` cases (503, 429 and a 403 with `x-ratelimit-remaining: 0`) that expect `SERVICE_UNAVAILABLE`.
- **Outcome:** The unit tests were written against mocked Prisma and not run, and no lint or typecheck was run for this change. The mapper's other codes are covered by `octokit-error.test.ts`. There is still no retry button or failure message on the resume page, and `GITHUB_APP_SUSPENDED`, `GITHUB_CONNECTION_REQUIRED` and `INTERNAL_ERROR` still get 409.

## 2026-11-26

### Retry for a Resume That Failed With SERVICE_UNAVAILABLE

- **Decision:** A failed resume is retried on the same id, and the job reuses the analysis it already stored; see [ADR 0004](adr/0004-retry-a-failed-resume-from-its-stored-analysis.md).
- **Problem:** A resume that failed with `SERVICE_UNAVAILABLE` (Redis down at Analyze, Gemini overloaded, database unreachable) could not be continued, and nothing recorded which stored analyses belonged to it.
- **Solution:**
  1. **Schema — `apps/backend/prisma/schema.prisma`, migration `20261121115623_add_resume_analyzed_repo_ids`**: `Resume.analyzedRepoIds`, a string list of the repositories whose analysis was stored for the resume.
  2. **Analysis — `apps/backend/src/services/analysis.service.ts`, `types/analysis.ts`**: `getStoredAnalyses` loads the rows for a user and a list of repository ids and rebuilds the summaries from `data` and `fileContents`.
  3. **Resume writes — `apps/backend/src/services/resume.service.ts`, `types/resume.ts`**: `saveAnalyzedRepoIds` and `resetFailedResume` are conditional updates (`GENERATING` and `FAILED` with `SERVICE_UNAVAILABLE` respectively); `getResumeIdForUser` is a user-scoped id lookup; `getResumeByIdForWorker` also selects `analyzedRepoIds`.
  4. **Job — `apps/backend/src/services/resume-generation.service.ts`**: `generateResume` takes the stored rows (`loadStoredAnalysis`) when every id in `analyzedRepoIds` has one, skipping the GitHub checks, the analysis and `saveFailedRepoNames`. Otherwise `analyzeAndStoreRepositories` runs the GitHub checks and the analysis, then saves `failedRepoNames` (always, even empty) and the analyses plus `analyzedRepoIds` in parallel with `Promise.allSettled`; the first rejection is rethrown for a job retry.
  5. **Retry — `apps/backend/src/services/resume-generation.service.ts`, `controllers/resume.controller.ts`, `routes/resume.router.ts`, `schemas/resume.schema.ts`, `packages/shared/src/types/errors.ts`**: `POST /api/v1/resumes/:id/retry` validates the id as a UUID, then `retryResumeGeneration` looks the resume up for the user (404), resets it (409 `RESUME_NOT_RETRYABLE`), removes the old job (`removeResumeGenerationJob`) and adds a new one. If removing or adding fails, the resume is marked `FAILED` with `SERVICE_UNAVAILABLE` again and the route answers 503.
- **Outcome:** Unit tests with mocked Prisma and BullMQ cover `retryResumeGeneration`, the reuse and fallback branches of `generateResume`, `resetFailedResume`, `saveAnalyzedRepoIds`, `getResumeIdForUser` (its `where` and `select`), `getStoredAnalyses` and the `validateParams` middleware. On 2026-11-25 `typecheck:backend` passed, `lint` passed and `test:backend` passed except two failures in files this work does not touch (`error.test.ts`, `project-structure-detected-area-candidates.test.ts`); none of the three was rerun after the final refactors. The manual scenarios (Redis down at retry, Gemini failing once with a 503 then retry) were not run. There is no retry button yet, other failure reasons are rejected with 409, and if only `saveFailedRepoNames` fails a later attempt never saves the failed names.

## 2026-11-20

### Resume Content Generated by a Queue Worker

- **Decision:** Analyze queues a job and a separate worker process generates the resume content; see [ADR 0003](adr/0003-generate-resume-content-in-a-queue-worker.md).
- **Problem:** A new resume stayed empty in `GENERATING`: nothing analyzed the repositories, wrote the headline, summary, skills and projects, or set `onboardingCompletedAt`.
- **Solution:**
  1. **Queue — `apps/backend/src/lib/resume-queue.ts`, `lib/queue-config.ts`, `services/resume-generation.service.ts`**: `enqueueResumeGeneration` adds a `generate-resume` job with the resume id as the job id, 3 attempts and exponential backoff from 5 seconds. `analyzeGithubRepos` calls it after `createResume`; if Redis rejects it, the resume is marked `FAILED` with `SERVICE_UNAVAILABLE` and the route still returns the id.
  2. **Worker — `apps/backend/src/lib/resume-worker.ts`, `worker-runner.ts`**: One BullMQ worker runs `generateResume`. Only the last failed attempt marks the resume `FAILED` (`failResumeGeneration`).
  3. **Job — `apps/backend/src/services/resume-generation.service.ts`**: Skips a missing resume or one that is not `GENERATING`. It refreshes the GitHub token, runs `analyzeGithubRepositories`, stores the analyses (`analysis.service.ts`) and calls Gemini. A missing connection, suspended app, no analyzable repository (`GITHUB_REPO_ANALYSIS_FAILED`) or a failed Gemini call marks the resume `FAILED` and returns; any other error is thrown for a job retry.
  4. **Gemini — `apps/backend/src/services/resume-ai.service.ts`, `lib/resume-ai-client.ts`, `prompts/resume-content.prompt.ts`, `schemas/resume-content.schema.ts`, `services/resume-evidence.service.ts`**: `capEvidence` cuts the evidence to 90,000 characters; the model `models/gemini-3.5-flash-lite` returns JSON validated by `resumeContentSchema`. A reply that is not valid JSON, fails the schema or names an unknown `repoId` is requested once more. The model returns only `repoId` for each project; the name and URL come from the analyzed repository.
  5. **Save — `apps/backend/src/services/resume.service.ts`**: `saveResumeContent` writes headline, summary, skill groups and projects, marks the resume `READY` and sets `User.onboardingCompletedAt` in one transaction, and only while the resume is still `GENERATING`.
  6. **Page — `apps/frontend/app/(resume)/resumes/[id]/page.tsx`, `apps/backend/src/routes/resume.router.ts`, `controllers/resume.controller.ts`**: `GET /api/v1/resumes/:id` returns the resume with its skill groups and projects; the page shows the status, failure reason and content.
- **Outcome:** Checked by hand with the real Gemini free tier and failure injection: a 1 ms Gemini timeout, two bad replies, oversized evidence, a rolled-back save, the database unreachable (a stalled job was picked up by another worker and finished) and Redis down at Analyze. A resume stuck in `GENERATING` if the worker dies is not swept, there is no retry flow or user-facing failure message, and the unknown-`repoId` path was not run. No test, lint or typecheck was run after the final refactors.

## 2026-11-07

### Idempotency Key Stops Duplicate Resumes

- **Decision:** The analyze request carries an idempotency key made in the browser and stored on the resume; see [ADR 0002](adr/0002-store-idempotency-key-on-the-created-row.md).
- **Problem:** A server action gives up after 15 seconds without cancelling the backend, so a retry after a timeout created a second resume. A double submit could do the same.
- **Solution:**
  1. **Schema — `apps/backend/prisma/schema.prisma`, migration `20261107090000_add_resume_idempotency_key`**: Nullable `Resume.idempotencyKey` with a unique constraint on `(userId, idempotencyKey)`.
  2. **Service — `apps/backend/src/services/resume.service.ts`**: `createResume` looks the key up first and returns that resume's id; otherwise it inserts with the key. A `P2002` from a concurrent insert is caught and answered with the winning resume's id; any other error is rethrown.
  3. **Request — `apps/backend/src/schemas/github.schema.ts`, `apps/backend/src/controllers/github.controller.ts`**: The body requires `idempotencyKey` (a UUID) and the controller passes it to the service.
  4. **Frontend — `apps/frontend/app/components/onboarding/github/github-step.tsx`, `apps/frontend/lib/types/github.ts`**: One ref holds the key and the last selected repository ids. The same set of ids reuses the key; any other selection gets a new one.
- **Outcome:** Checked by hand against the Neon database with a temporary 20-second backend delay (since removed): the first click timed out, the second click returned the same resume id, and the table gained one row. The `P2002` branch has never run, a replay does not compare the repository ids stored on the resume, and no test, lint or typecheck was run. Rows created before this change have a null key. The Redis `idempotency()` middleware is not used for this route.

## 2026-11-06

### GitHub Analyze Creates a Resume and Redirects

- **Problem:** Analyze waited for the whole repository analysis and showed nothing from it except a warning toast; the resume story needs the resume to exist first and the user to land on it. Errors from the call were also not mapped to what the user can do next.
- **Solution:**
  1. **Success — `apps/frontend/app/components/onboarding/github/github-step.tsx`**: `onSuccess` pushes `/resumes/{id}` (`ROUTES.RESUMES` from `apps/frontend/lib/config/constants.ts`). The `failedRepoIds` warning toast was removed because the response no longer carries it.
  2. **Contract — `apps/frontend/lib/types/github.ts`, `packages/shared/src/types/resume.ts`**: `AnalyzeGithubReposOutput` is `CreateResumeResponse` (`{ id }`).
  3. **Errors — same component**: `GITHUB_CONNECTION_REQUIRED` keeps the reconnect page; `UNAUTHORIZED` shows no toast because the query provider redirects (see the auth changelog); `VALIDATION_ERROR` and `BAD_REQUEST` show the generic `INTERNAL_ERROR` message because the global validation text talks about a form; `RATE_LIMIT_EXCEEDED` keeps its 10-second toast; everything else uses the shared toast. No Retry button, because the picker and the Analyze button stay on screen.
  4. **Messages — `apps/frontend/lib/utils/error-toast.tsx`**: Friendly messages for `USER_NOT_FOUND` and `INVALID_RESPONSE`; `NETWORK_ERROR` no longer tells the user to check their internet, because it is also raised when the Next server cannot reach the backend.
  5. **Timeouts — `apps/frontend/lib/actions/_action.ts`, `apps/frontend/lib/api/client.ts`**: `defineAction` passes a 15-second `timeoutMs` to `backendRequest`, whose abort resolves as `NETWORK_ERROR`.
  6. **Reads — `apps/frontend/lib/http/`**: `clientGet` returns `NETWORK_ERROR` and `INVALID_RESPONSE` results instead of throwing or returning `null`, queries pass the TanStack `signal` through for cancellation, and the repositories query retries once only for status 500 and above.
- **Outcome:** Analyze creates a resume and navigates to `/resumes/{id}`, which has no page yet. A server action no longer waits on the backend indefinitely. With the browser offline, the Analyze button was seen to stay pending with no request in the Network tab; this is unresolved and was not reproduced in a production build. No component test covers the new error handling, and no test, lint or typecheck result is recorded.

### Onboarding Gate Moves to a Server Layout

- **Problem:** The Clerk middleware decided the onboarding redirect by fetching `/api/onboarding/status` for every protected request and checking whether a base resume existed.
- **Solution:**
  1. **Status — `apps/backend/src/services/onboarding.service.ts`, `controllers/onboarding.controller.ts`, `types/onboarding.ts`**: `GET /api/v1/onboarding/status` returns `{ onboardingCompletedAt }` read from `User`, `null` when not completed or no user row exists.
  2. **Gate — `apps/frontend/app/onboarding/layout.tsx`, `apps/frontend/lib/auth/guards.ts`**: The layout calls `requireNotOnboardedUser`, which redirects completed users to `/resumes`, redirects to sign-in on a 401 from the status call, and throws on any other failure or an invalid status body.
  3. **Removed — `apps/frontend/app/api/onboarding/status/route.ts`**: The Next route handler used by the middleware was deleted.
  4. **Schema and types — `apps/frontend/lib/schemas/onboarding.ts`, `apps/frontend/lib/types/onboarding.ts`**: `onboardingStatusSchema` validates the status body.
- **Outcome:** Onboarding access is decided by a server layout instead of the middleware. Nothing sets `onboardingCompletedAt` yet, so every user is treated as not onboarded. `guards.test.ts` covers the guards; it was not run.

### Resume Data Model Rewrite

- **Decision:** A user's profile and each resume are separate row sets, and a resume owns copies of the profile data; see [ADR 0001](adr/0001-copy-profile-data-into-each-resume.md).
- **Problem:** `BaseResume` and `CustomizedResume` stored a resume as one JSON column and could not express profile data, a generating state or per-resume sections.
- **Solution:**
  1. **Schema — `apps/backend/prisma/schema.prisma`, migration `20261104125831_resume_rewrite`**: Dropped `base_resumes`, `customized_resumes` and `BaseResumeStatus`. Added `Profile`, `Analysis`, `Resume` (`ResumeStatus`: `GENERATING`, `READY`, `FAILED`), `Contact`, `Project`, `Experience`, `SkillGroup`, `Education`, `Certification`, `Language` and `User.onboardingCompletedAt`. Contact, experience, education, certification and language rows carry a `CHECK` that exactly one of `profileId` and `resumeId` is set.
  2. **Service — `apps/backend/src/services/resume.service.ts`, `apps/backend/src/types/resume.ts`**: `createResume` reads the profile and creates the resume with its copied rows in one nested write. Experiences and educations are ordered newest first with ongoing ones first, certifications by issue date newest first with undated last, languages by their own position; `position` is the index in that order. `sectionOrder` gets the default nine section names; headline, summary, projects and skill groups are left empty.
  3. **Removed — `apps/backend/src/controllers/resumes.controller.ts`, `routes/resumes.router.ts`, `services/resumes.service.ts`, `types/resumes.ts`, the `/resumes` mount**: `schemas/resumes.schema.ts` was emptied and is now a zero-byte file.
- **Outcome:** The backend can create a resume from a profile. The frontend files that targeted the removed `/resumes/base/{id}` endpoints (`app/api/resumes/base/[id]/route.ts`, `lib/data/resume.ts`, `lib/http/resumes-client.ts`, `lib/actions/resumes.actions.ts`) had no callers and were deleted afterwards, along with the emptied `schemas/resumes.schema.ts` and the three resume `*Locals` types in `apps/backend/src/types/locals.ts` that imported it. Nothing creates a `Profile` row yet, so `createResume` copies nothing for a user without one. `createResume` has no test. No migration, test, lint or typecheck result is recorded.

---

## 2026-10-23

### GitHub Step Error and Partial-Failure States

- **Problem:** `GitHubStep` showed one generic error view for repository loading and a default toast for analysis errors, so a revoked or uninstalled app, a suspended app, a rate limit and a partly failed analysis looked the same, and the analyze result was not read at all.
- **Solution:**
  1. **Repository-loading errors — `apps/frontend/app/components/onboarding/github/github-step.tsx`**: `GITHUB_APP_SUSPENDED` shows a full-page `ErrorState` with a back action only (the account owner must unsuspend the app); `GITHUB_CONNECTION_REQUIRED` shows "Reconnect your GitHub account" whose action restarts the installation flow; any other error keeps "Failed to fetch repositories" with a refetch action. The one-use `github-error-view.tsx` was deleted and its `ErrorState` is used directly.
  2. **Analysis errors — same file**: `useActionMutation` for analyze runs with `showErrorToast: false`. `GITHUB_CONNECTION_REQUIRED` renders the same reconnect page; every other error shows the shared error toast, kept for 10 seconds for `RATE_LIMIT_EXCEEDED`.
  3. **Partial failure — same file**: When the analyze response lists `failedRepoIds`, a 10-second warning toast names those repositories by full name.
  4. **Messages — `apps/frontend/lib/utils/error-toast.tsx`**: Friendly messages for `GITHUB_CONNECTION_REQUIRED`, `GITHUB_API_ERROR` and `GITHUB_APP_SUSPENDED`; the rate-limit message comes from the server.
  5. **Types — `apps/frontend/lib/types/github.ts`**: `AnalyzeGithubReposOutput` is now `AnalyzeGithubReposResponse` from `shared`.
- **Outcome:** A required reconnect, a suspended app, a rate limit and a partly failed analysis each get a distinct response. The UI still shows nothing from the analysis itself beyond the warning toast. No component test covers these states, and no test, lint or typecheck result is recorded for this frontend change.

## 2026-09-01

### GitHub Repo Card Selection Indicator and Checkbox Semantics

- **Problem:** The GitHub repo picker card signalled selection mainly through card border/background color plus a checkmark badge that only appeared after selection, so nothing communicated that the list was multi-select before the first click, and the card exposed itself as `role="button"` with `aria-pressed`, which does not read as a multi-select toggle. Cards in a row also varied in height with description length.
- **Solution:**
  1. **Persistent selection control — `apps/frontend/app/components/onboarding/github/github-repo-card.tsx`**: Replaced the conditional `framer-motion` checkmark badge with an always-rendered HeroUI `Checkbox` wrapped in an `inert` span (plus `isReadOnly` to silence the controlled-without-`onChange` warning) so the box is visible in every state, stays out of focus and the accessibility tree, and lets clicks fall through to the card.
  2. **Toggle semantics — same file**: Switched the card from `role="button"` + `aria-pressed` to `role="checkbox"` + `aria-checked`, added a `maxRepos` prop used for a `title` hint on limit-disabled cards, and simplified the selected treatment (dropped the redundant `ring`, added `shadow-sm` and a selected-state hover).
  3. **Equal-height rows — `github-repo-selection-results.tsx`**: Added `auto-rows-fr` to the grid, passed `maxRepos` through, and removed the `framer-motion` grid fade-in wrapper.
  4. **Skeleton parity — `github-repo-grid-skeleton.tsx`**: Added a `size-5` rounded placeholder so the loading card matches the new indicator slot.
- **Outcome:** The repo picker shows a checkbox affordance before any selection, exposes a multi-select toggle to assistive tech, and renders uniform-height cards; `framer-motion` is no longer imported by the card or results components.

## 2026-08-21

### GitHub-Only Method Selection

- **Problem:** `MethodSelection` offered Upload and Manual Entry alongside GitHub import, but onboarding is narrowing to a GitHub-only critical path.
- **Solution:**
  1. **`apps/frontend/app/components/onboarding/method-selection.tsx`**: Commented out the Upload and Manual Entry method cards, updated the intro copy to "master resume," and centered the single remaining GitHub card.
  2. Left `apps/frontend/app/onboarding/page.tsx` unchanged: `upload` and `manual` remain valid `?method=` values, so both flows stay reachable directly and their components stay in the codebase.
  3. Minor spacing cleanup in `github-repo-selection-actions.tsx`, `github-repo-selection-results.tsx`, and `github-repo-selection-toolbar.tsx`.
- **Outcome:** New users only see GitHub import as a choice; Upload and Manual Entry are dormant but not deleted, preserving the existing tested implementations for a possible future re-introduction.

## 2026-08-19

### Installation-Scoped GitHub Repository Picker

- **Problem:** The GitHub picker assumed a user OAuth connection with account identity fields and a bare repository array, while the backend now connects through GitHub App installations and returns installation repository metadata.
- **Solution:**
  1. Updated `apps/frontend/lib/types/github.ts` and `github-repo-selection-view.tsx` to consume `FetchGithubReposResponse`, using `repositories` for filtering and `total_count` for the displayed repository count.
  2. Removed the connected-account identity display from `github-repo-selection-header.tsx` because the client-safe GitHub connection response no longer contains user-profile fields.
  3. Kept the existing Analyze UI handoff in `github-step.tsx`; its temporary backend endpoint now returns an empty response while project-structure analysis is paused.
- **Outcome:** GitHub onboarding renders the repositories available to the installed App without relying on retired OAuth profile fields, while preserving the existing selection workflow.
