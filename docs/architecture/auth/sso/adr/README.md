# Auth SSO ADRs

Architecture Decision Records for this domain.

Add an ADR only when the decision is durable enough that future contributors should not accidentally reverse it.

- [0001-start-login-oauth-with-signin-create.md](0001-start-login-oauth-with-signin-create.md) - Login starts Google and Apple with `signIn.create()`, because `signIn.sso()` can do nothing after an abandoned attempt.
