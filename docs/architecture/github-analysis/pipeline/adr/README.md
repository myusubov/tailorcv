# GitHub Analysis Pipeline ADRs

Architecture Decision Records for this domain.

Add an ADR only when the decision is durable enough that future contributors should not accidentally reverse it.

- [0001-use-github-app-installations.md](0001-use-github-app-installations.md) - The GitHub App installation is the connection boundary.
- [0002-scope-github-failures-by-blast-radius.md](0002-scope-github-failures-by-blast-radius.md) - Which GitHub failures degrade one repository or file and which reject the call.
- [0003-start-github-connect-with-user-authorization.md](0003-start-github-connect-with-user-authorization.md) - Connect authorizes first and installs only when needed; one GitHub App per environment.
- [0004-receive-the-github-callback-on-the-frontend.md](0004-receive-the-github-callback-on-the-frontend.md) - The deployed callback goes through a frontend route, because the backend cannot see the session cookie.
