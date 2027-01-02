# ADR 0008: Lock the Resume Row Before Writing Its Sections

- **Status:** Accepted
- **Date:** 2026-12-31
- **Domain:** docs/architecture/onboarding/
- **Related changelog entry:** [changelog.md](../changelog.md#edit-headline-summary-and-skill-groups-backend)

---

## Context

A section write is allowed only on the signed-in user's `READY` resume. Two requests can reach the same resume at once: two creates can read the same highest position, and a delete can land between another request's check and its write.

## Decision

Each skill group write runs in one transaction whose first statement updates the resume's `updatedAt`, matching the resume id and user id, and returns its status (`lockReadyResume`). PostgreSQL then holds that row until the transaction ends.

Rules a change must keep:

- Call it before any read or write of the section.
- Throw inside the transaction: no row is a 404 "Resume not found", and a status other than `READY` is a 404 "Resume is not ready". The throw also undoes the new date.
- The check stays in the service, so no route can leave it out.

Headline and summary are columns of the resume row itself, so one filtered update covers them without a transaction.

## Considered Options

| Option                                            | Tradeoff                                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Update the resume first in a transaction (chosen) | One query for the owner, the status and the lock. Writes to one resume run one at a time.               |
| Read the resume, check it, then write             | Simpler to read, but two requests can pass the same check.                                              |
| Route middleware                                  | Shortens the services, but a route without it is unprotected, and it locks nothing for the transaction. |
| Put `READY` in the update's filter                | One check less, but a missing resume and a resume that is not ready get the same answer.                |

## Consequences

- Every section edit also changes the resume's `updatedAt`.
- Since 2027-01-01 `lockReadyResume` is in `resume-lock.service.ts`, and the project and spoken language writes follow the same rules as the skill group writes. The experience, education and certification writes follow them since 2027-01-02.
- Unit tests check the order of the calls with mocked Prisma. The waiting itself was not tried against a real database.
- Since 2027-01-02 a section create stores the request's idempotency key, unique per resume, and looks it up after the lock ([ADR 0002](0002-store-idempotency-key-on-the-created-row.md) has the reason for the key). The lock is what makes that lookup safe without catching `P2002`, so the lookup must not move above it.

## References

- `apps/backend/src/services/resume-skills.service.ts`
- `apps/backend/src/services/resume-skills.service.test.ts`
