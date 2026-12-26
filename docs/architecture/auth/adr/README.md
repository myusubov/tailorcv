# Auth ADRs

Architecture Decision Records for this domain.

Add an ADR only when the decision is durable enough that future contributors should not accidentally reverse it.

- [0001-use-clerks-account-window.md](0001-use-clerks-account-window.md) - Account management uses Clerk's prebuilt window, opened from our own menu; sign-in and sign-up stay custom.
- [0002-check-onboarding-in-each-page.md](0002-check-onboarding-in-each-page.md) - Each `(app)` page calls its own guard, because a resume must open before onboarding is complete.
