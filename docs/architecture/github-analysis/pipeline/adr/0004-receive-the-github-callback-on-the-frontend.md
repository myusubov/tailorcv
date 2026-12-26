# ADR 0004: Receive the Deployed GitHub Callback on the Frontend

- **Status:** Accepted
- **Date:** 2026-12-26
- **Domain:** `docs/architecture/github-analysis/pipeline/`
- **Related changelog entry:** [../changelog.md](../changelog.md)

---

## Context

GitHub returned the browser straight to the backend's callback. Clerk's `__session` cookie is set on the frontend's domain only, so on a backend with a different domain (Fly) the user appeared signed out and no connection was saved. A browser redirect cannot carry an `Authorization` header, which Clerk requires across origins.

## Decision

On the deployed environment, the GitHub App's Callback URL and `GITHUB_APP_CALLBACK_URL` point at the frontend route `GET /api/github/callback`. The route calls the backend callback with the same query string and the user's session token, without following redirects, and sends the browser to the address the backend returns.

Local development keeps returning straight to the backend, where the cookie is sent because cookies ignore ports on `localhost`.

## Considered Options

| Option                                          | Tradeoff                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Return straight to the backend                  | No frontend code, but the deployed backend cannot see the session.                                |
| Move the backend to a subdomain of the frontend | Clerk's `__session` cookie is not shared with subdomains, so it would not help.                   |
| Next.js rewrite to the backend callback         | Less code, but depends on the backend accepting a proxied cookie. Not tried.                      |
| Frontend route that forwards the session token  | A small route to maintain; authenticates the backend the same way as every other request. Chosen. |

## Consequences

- The callback is an API route that causes a write, an exception to the frontend rule that API routes only read.
- `FRONTEND_URL` must be the domain the user is signed in on.
- Local development still needs `requireClerkAuthOrRedirect` on the backend callback.

## References

- `apps/frontend/app/api/github/callback/route.ts`
- `apps/frontend/lib/api/backend.ts`
- `apps/backend/src/routes/github.router.ts`
