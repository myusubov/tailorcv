# ADR 0003: Start GitHub Connect with User Authorization

- **Status:** Accepted
- **Date:** 2026-12-26
- **Domain:** `docs/architecture/github-analysis/pipeline/`
- **Related changelog entry:** [../changelog.md](../changelog.md)

---

## Context

Connect opened the app's installation page. When the app was already installed, GitHub did not send the user back, so no connection was saved. The installation URL also takes no `redirect_uri`: after installing, GitHub always uses the app's first Callback URL, so one app could not serve both local development and the Fly backend.

This replaces how [ADR 0001](0001-use-github-app-installations.md) starts the flow. The installation stays the connection boundary.

## Decision

Connect sends the user to GitHub's authorization URL with a `state` and `redirect_uri`. The callback reads the GitHub login and looks up the app on that personal account with the app JWT. It redirects to the installation URL, with a new `state`, only when there is no installation. A suspended installation saves no connection.

Each environment has its own GitHub App: `tailorcv-local` for local development and `tailorcv-dev` for the Fly backend.

## Considered Options

| Option                                                         | Tradeoff                                                                                      |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Open the installation page first                               | One step for a new user, but never returns when the app is already installed.                 |
| Authorize, then list the installations the user can access     | Could include organizations, but the user would have to choose which installation to connect. |
| Authorize, then look up the app on the user's personal account | No choice to make, but organizations are left out. Chosen.                                    |
| One GitHub App for local development and Fly                   | One set of keys, but every new installation returns to the same first Callback URL.           |

## Consequences

- Reconnecting, or connecting a second TailorCV account, works when the app is already installed on the personal account.
- A new user passes through authorization and then installation, with a separate `state` for each.
- Organization installations are not supported.
- The callback needs the Clerk session cookie, which stays on the frontend's domain. On a different domain, as with the Fly backend, the user is expected to appear signed out. Not tested.

## References

- `apps/backend/src/services/github.service.ts`
- `apps/backend/src/controllers/github.controller.ts`
- `apps/backend/src/middleware/auth.ts`
