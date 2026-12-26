# ADR 0001: Start Login OAuth with `signIn.create()`

- **Status:** Accepted
- **Date:** 2026-12-27
- **Domain:** `docs/architecture/auth/sso/`
- **Related changelog entry:** [changelog.md](../changelog.md), "Login OAuth Starts Reliably and Clerk Finishes the Callback"

---

## Context

`signIn.sso()` is Clerk's direct way to start a Google or Apple login. Twice it left users
stuck when an unfinished sign-in was still in the browser: in April 2026 it resumed the
abandoned provider, and in December 2026 the button showed its spinner for a moment and
nothing happened, with no error returned.

The code moved to `signIn.create()` in April, back to `signIn.sso()` in August because it
is simpler, and the problem returned.

## Decision

Login starts OAuth with `signIn.create({ strategy, redirectUrl, actionCompleteRedirectUrl })`
and then opens `signIn.firstFactorVerification.externalVerificationRedirectURL` itself.

Registration keeps `signUp.sso()`. The December problem was not seen there, although the
April notes list `signUp.sso()` as unreliable too.

## Considered Alternatives

| Option                                 | Tradeoff                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------- |
| `signIn.sso()`                         | Less code, but can do nothing and report no error after an abandoned attempt                |
| `signIn.reset()` before `signIn.sso()` | Did not reliably create a new attempt when tried in April 2026                              |
| `signIn.create()` and our own redirect | Always creates a new attempt; we must open the provider's page and handle a missing address |

## Consequences

- Login and registration start OAuth differently on purpose.
- Before moving login back to `signIn.sso()`, start a login, go back from the provider's page and click again, with the same provider and with the other one. No automated test covers this.

## References

- `apps/frontend/app/components/auth/login/use-login-flow.ts`
- `apps/frontend/lib/auth/return-url.ts`
- [SSO README](../README.md)
