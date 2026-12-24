# ADR 0007: Stream Resume Stages Over Server-Sent Events

- **Status:** Accepted
- **Date:** 2026-12-21
- **Domain:** docs/architecture/onboarding/
- **Related changelog entry:** [changelog.md](../changelog.md#resume-stages-streamed-over-server-sent-events)

---

## Context

A resume is `GENERATING` for tens of seconds ([ADR 0003](0003-generate-resume-content-in-a-queue-worker.md)). `/resumes/{id}` loads it once per request, so the page shows the end only after a reload and never says what the job is doing. The API already runs on Redis for the queue, and the project runs on free tiers, so a Redis connection per open page is not acceptable.

## Decision

`GET /api/v1/resumes/:id/stream` opens a server-sent event stream for a resume of the signed-in user (404 otherwise). The API process holds one BullMQ `QueueEvents` for the generation queue (`lib/resume-queue-events.ts`); each open stream adds its own `progress` and `completed` listeners to it and removes them when the page closes.

The worker reports the stage through `job.updateProgress({ stage })`: `reading` when it analyzes repositories and `writing` before the Gemini call. After the last failed attempt and the saved `FAILED`, it reports `{ status: 'FAILED' }` the same way, because BullMQ's own `failed` event fires before the status is saved. On `completed` the stream reads the status from the database and sends it; the database stays the source of truth for the status.

Rules a change must keep:

- Attach the listeners before reading the status and stage, so no event between the reads is missed.
- Once the final status or a progress message was sent (or the stream ended on an error), the first message must not follow it.
- A progress message is only forwarded for the stream's own resume (the job id is the resume id).
- The server does not end a stream after the final status; the page closes it.

**Update, 2026-12-23:** every message now carries both `status` and `stage`, so the browser saves it without merging. Stage reports add status `GENERATING`, and final messages and a connect message without a stage send `stage: null`. This replaces the single-field message shapes above and under Consequences. The Next.js route and hook now exist.

**Update, 2026-12-24:** messages also carry `reusedAnalysis`, and `getResumeGenerationStage` is now `getResumeGenerationProgress`. The browser saves only `GENERATING` messages; on a final one it refetches the resume, and it also refetches every 10 seconds while generating, so a missed message still ends in the result. The progress screen on `/resumes/{id}` consumes the stream.

## Considered Options

| Option                                  | Tradeoff                                                                                                                                                                   |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SSE fed by BullMQ queue events (chosen) | The page learns each stage and the end at once, over plain HTTP, with no new storage. Holds one HTTP connection per open page, and the stage lives only in Redis job data. |
| Poll `GET /api/v1/resumes/:id`          | Simplest, no long connection. Adds a delay and a request per interval, and shows no stage unless one is stored.                                                            |
| Store the stage on the resume row       | The stage survives a Redis flush. Needs a migration and a write per stage, and the page would still poll.                                                                  |
| WebSocket                               | Two-way, but nothing is sent from the page, and it needs its own server setup and auth.                                                                                    |

## Consequences

- Each open page costs one HTTP connection and two listeners on the shared `QueueEvents`; its listener limit is removed, so Node's warning at 10 listeners is off.
- The stage exists only while the job exists in Redis. After the retention set in `lib/resume-queue.ts` the connect message carries no stage, only the status.
- A failed `updateProgress` is only logged: a page can miss a stage, or miss `{ status: 'FAILED' }` until it reconnects and reads the stored status.
- A page that connects while the job runs can get progress messages before, or without, a first message: the first message is dropped when progress arrived while it was being read.
- Streams never end on their own, so `openSseStream` keeps each open response in `openStreams` and `server.ts` ends them all when a shutdown starts; other requests finish on their own.
- No heartbeat is sent, and whether a proxy keeps an idle stream open was not checked.
- Unit tests with mocked services and queue events cover `streamResumeController`; three cases are still `it.todo`, no test covers the worker's progress reports, and nothing ran against a real Redis or a browser.
- The Next.js route and page that consume the stream are follow-up work.

## References

- `apps/backend/src/controllers/resume.controller.ts` (`streamResumeController`), `apps/backend/src/routes/resume.router.ts`
- `apps/backend/src/utils/sse.ts`, `apps/backend/src/lib/resume-queue-events.ts`
- `apps/backend/src/lib/resume-worker.ts`, `apps/backend/src/services/resume-generation.service.ts` (`getResumeGenerationProgress`)
- `apps/backend/src/controllers/resume.controller.test.ts`
