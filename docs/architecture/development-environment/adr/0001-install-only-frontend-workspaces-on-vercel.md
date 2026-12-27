# ADR 0001: Install Only the Frontend Workspaces on Vercel

- **Status:** Accepted
- **Date:** 2026-12-27
- **Domain:** `docs/architecture/development-environment/`
- **Related changelog entry:** [changelog.md](../changelog.md), "Node 24 and a Frontend-Only Vercel Install"

---

## Context

Vercel builds only the frontend, but `npm install` installed every workspace. A cached build
spent 69 of its 108 seconds installing, including the backend's packages.

## Decision

`vercel.json` installs `frontend`, `shared` and the root workspace, with no audit or funding
notice. `shared` stays in the list because the build type-checks frontend tests, which import
`vitest`, and `shared` declares it.

## Considered Alternatives

| Option                   | Tradeoff                                                                       |
| ------------------------ | ------------------------------------------------------------------------------ |
| `npm install` everything | A frontend import of an undeclared package still resolves, but builds are slow |
| Frontend workspaces only | Faster, but every package the frontend imports must be declared                |

## Consequences

- A package the frontend imports must be declared by `frontend`, `shared` or the root, or
  arrive with one of their dependencies. CI installs everything, so CI does not catch this.
- A cached build can hide a missing package until the cache is dropped.
- The Vercel build log no longer shows the audit summary.

## References

- `vercel.json`
- `apps/frontend/lib/utils/utils.ts`, which imported the backend's copy of `@clerk/shared`
