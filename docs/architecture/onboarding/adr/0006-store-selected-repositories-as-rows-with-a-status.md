# ADR 0006: Store Selected Repositories as Rows With a Status

- **Status:** Accepted; replaces the stored list of analyzed ids in [ADR 0004](0004-retry-a-failed-resume-from-its-stored-analysis.md) and the failed-names list in [ADR 0005](0005-retryable-failure-reasons-and-github-errors-in-the-job.md)
- **Date:** 2026-12-09
- **Domain:** docs/architecture/onboarding/
- **Related changelog entry:** [changelog.md](../changelog.md#selected-repositories-stored-as-rows-with-a-status)

---

## Context

A resume recorded its repositories in three string lists on the `Resume` row: `sourceRepoIds` (selected), `analyzedRepoIds` (analysis stored) and `failedRepoNames` (could not be analyzed). One repository's state was spread over three arrays, and a repository's name existed only after it failed. The resume page needs the names of the selected repositories and a warning that names the ones that failed, and each of those answers had to be rebuilt by comparing lists.

## Decision

`ResumeRepository` holds one row per selected repository: the resume, the GitHub repository id (`githubRepoId`, a string), its full name (`repoFullName`) and a `status` of `PENDING`, `ANALYZED` or `FAILED`. A repository appears once per resume (unique on `resumeId` and `githubRepoId`), and the rows are deleted with the resume. The three list columns are dropped.

`createResume` creates the rows as `PENDING` in the same write as the resume. The Analyze request carries `repos: [{ id, fullName }]` instead of `repoIds`, so the names come from the browser, which already has them from the repository list. The schema accepts 1 to 3 repositories with no repeated id, and the row insert skips duplicates as a second guard.

After the analysis, the job sets the failed repositories `FAILED` and, once `storeAnalyses` succeeded, the analyzed ones `ANALYZED`, through `updateResumeRepositoriesStatus`. A retry reuses the stored analysis only for the `ANALYZED` rows and runs the full flow when one of them has no stored analysis, or when none is `ANALYZED`. The job fails the resume with `GITHUB_REPO_ANALYSIS_FAILED` when the number of failed repositories equals the number of rows. `GET /api/v1/resumes/:id` returns the rows ordered by `repoFullName`, and the resume page lists the `FAILED` ones in a warning when the resume is `READY`.

Existing resumes are not migrated: the migration drops the three columns and their data.

## Considered Options

| Option | Tradeoff |
| ------ | -------- |
| One row per repository with a status (chosen) | One place to read a repository's id, name and state; costs a table and one extra read of at most three rows per resume. |
| Keep the three lists | No migration, but every question about one repository compares arrays, and names exist only for failures. |
| Keep the ids and fetch names from GitHub in the job | No client-supplied names, but the names would not exist until the job ran, and the page could not show them while the resume is `GENERATING`. |

## Consequences

- `repoFullName` is supplied by the browser and not checked against GitHub. It is shown only to the user who created the resume; the job reads repositories by id.
- `updateResumeRepositoriesStatus` does not check that the resume is still `GENERATING`; the writers it replaced did.
- A resume created before this change has no rows. If one was still `GENERATING` when the migration ran, the job has nothing to analyze, and the all-failed check (0 of 0) would mark it `FAILED` with `GITHUB_REPO_ANALYSIS_FAILED`, which retries the same way. This was not run; leaving old resumes unmigrated was a deliberate choice.
- If only the `FAILED` update fails while the `ANALYZED` update succeeds, a later attempt reuses the stored analysis and the failed repository stays `PENDING`, so the page does not warn about it. This was accepted as rare, like the case it replaces in ADR 0004.
- A repository's reason for failing is still not stored; `status` says only that it failed.

## References

- `apps/backend/prisma/schema.prisma`, `apps/backend/prisma/migrations/20261209085948_add_resume_repositories/migration.sql`
- `apps/backend/src/services/resume.service.ts` (`createResume`, `updateResumeRepositoriesStatus`, `getResumeForUser`, `getResumeByIdForWorker`)
- `apps/backend/src/services/resume-generation.service.ts`
- `apps/backend/src/schemas/github.schema.ts`, `apps/backend/src/controllers/github.controller.ts`
- `apps/frontend/app/components/onboarding/github/github-step.tsx`, `apps/frontend/app/(resume)/resumes/[id]/page.tsx`
- `apps/backend/src/services/resume.service.test.ts`, `apps/backend/src/services/resume-generation.service.test.ts`
