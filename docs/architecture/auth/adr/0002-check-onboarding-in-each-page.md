# ADR 0002: Check Onboarding in Each App Page, Not in the Layout

- **Status:** Accepted
- **Date:** 2026-12-27
- **Domain:** `docs/architecture/auth/`
- **Related changelog entry:** [changelog.md](../changelog.md), "App Pages Check Access Themselves"

---

## Context

The `(app)` layout ran `requireOnboardedUser`, so `/resumes/[id]` had to live outside it: a
new user watches their first resume being generated before onboarding counts as complete.
That left the page without the navigation that `/resumes` has.

## Decision

`(app)/layout.tsx` checks nothing. Each page in the folder calls its own guard from
`lib/auth/guards.ts`: `/resumes`, `/projects` and `/settings` call `requireOnboardedUser`,
and `/resumes/[id]` calls `requireUser`.

## Considered Alternatives

| Option                                      | Tradeoff                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| Guard in the layout, resume page outside it | One check for all pages, but the resume page has no navigation            |
| Guard in each page                          | All pages share the layout, but a new page is open until it calls a guard |

## Consequences

- A new page in `(app)` must call a guard. Nothing enforces this.
- A new user sees the navigation while the first resume generates. Its links send them back to `/onboarding`.

## References

- `apps/frontend/app/(app)/`
- `apps/frontend/lib/auth/guards.ts`
