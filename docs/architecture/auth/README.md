# AUTH: Authentication & SSO Flow

> Hub doc for TailorCV's Clerk v7 custom auth system. Start here, then jump to the focused sub-doc that matches the change you are making.

---

## 1. Core Philosophy

### 1.1 Design Pillars

| Pillar                       | Description                                                                                                                 |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Custom auth flows**        | Sign-in and sign-up are custom, without `<SignIn />` or `<SignUp />`. Only account management uses Clerk's own window.      |
| **Controller/View split**    | Route files stay thin, flow hooks own Clerk orchestration, and view files are render-only.                                  |
| **v7 Future Resource API**   | Uses `SignInFutureResource` / `SignUpFutureResource` from `useSignIn()` / `useSignUp()` — not the legacy v6 resource types. |
| **`decorateUrl` everywhere** | All `finalize()` and `setActive()` calls use the `navigate` callback with `decorateUrl` for Safari ITP cookie refresh.      |

### 1.2 Key Decisions

- **`redirectCallbackUrl` vs `redirectUrl`**: `redirectCallbackUrl` = intermediate callback page (`/sso-callback`). `redirectUrl` = final destination after session is created. These are easy to swap — don't.
- **`signUp.finalize()` not `setActive()`**: Post-completion navigation uses `finalize()`.
- **Clerk finishes the SSO callback**: `/sso-callback` renders `HandleSSOCallback`; `useSSOCallback` only decides where the visitor goes next.
- **`auth_reason` login redirects**: When OAuth cannot finish sign-in because Clerk requires the primary factor, a second factor, or a password reset, redirect to `/login` with a reason code so the login page can explain the next step inline. The `session_expired` reason is used by the global 401 handler.
- **Route access lives in server layouts and pages, not `proxy.ts`**: `proxy.ts` has no route matchers. The guards are in `lib/auth/guards.ts`: `(auth)/layout.tsx` runs `redirectIfSignedIn`, and `onboarding/layout.tsx` runs `requireUser` through `OnboardingGate`. `(app)/layout.tsx` checks nothing: `/resumes`, `/projects` and `/settings` call `requireOnboardedUser`, and `/resumes/[id]` calls `requireUser` ([ADR 0002](adr/0002-check-onboarding-in-each-page.md)). `requireNotOnboardedUser` has no caller while "New resume" reuses onboarding.
- **Account management is Clerk's window**: the account menu in the main navigation opens it with `openUserProfile()`. See [ADR 0001](adr/0001-use-clerks-account-window.md).
- **One place handles an expired session**: `makeQueryClient` (`lib/query/query-client.ts`) gives the `QueryCache` and `MutationCache` an `onError` that sends any `UNAUTHORIZED` error to `/login?auth_reason=session_expired` with a full page load, once per load. Individual calls do not handle it.
- **The backend answers a missing session with a 401, never a redirect**: `requireClerkAuth` uses `getAuth` and forwards an `UNAUTHORIZED` `AppError`. Do not switch it back to Clerk's `requireAuth()`, which redirects and would hide the code from the handler above. The one exception is the GitHub callback, which the browser opens directly in local development: `requireClerkAuthOrRedirect` sends it to the session-expired login page. Deployed, it arrives through the frontend route `/api/github/callback` (see the GitHub pipeline [ADR 0004](../github-analysis/pipeline/adr/0004-receive-the-github-callback-on-the-frontend.md)).
- **No account profile names**: TailorCV auth flows do not collect or submit account first/last name. If Clerk reports `missing_requirements` for names, treat it as dashboard configuration drift.
- **Factor-specific social entry**: Login uses `signIn.create()` ([SSO ADR 0001](sso/adr/0001-start-login-oauth-with-signin-create.md)) and registration uses `signUp.sso()`; `/sso-callback` owns transfers between the two resources. `signUp.reset()` is reserved for an explicit registration restart, such as changing the email during verification.

---

## 2. Architecture Overview

### 2.1 Read Order

1. [flows/README.md](flows/README.md) for login, register, and forgot-password behavior
2. [sso/README.md](sso/README.md) for OAuth callback and retired `/sso-continue` guard behavior
3. [testing/README.md](testing/README.md) for Playwright, Gmail IMAP, and real-auth setup

### 2.2 High-Level Map

```
Email/password login            -> flows/README.md
Email/password sign-up          -> flows/README.md
Forgot-password                 -> flows/README.md + testing/README.md
Google/Apple OAuth              -> sso/README.md
SSO callback / retired guard    -> sso/README.md
Auth smoke / real auth testing  -> testing/README.md
```

---

## 3. Key Files & Entry Points

| File                                             | Purpose                                                                                                                                                                        | When to Read                                |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `docs/architecture/auth/flows/README.md`         | Main doc for login, register, forgot-password, and shared auth-controller patterns                                                                                             | Any non-SSO auth UI or flow change          |
| `docs/architecture/auth/sso/README.md`           | Main doc for OAuth start/callback/continuation behavior                                                                                                                        | Any Google/Apple auth or SSO routing change |
| `docs/architecture/auth/testing/README.md`       | Main doc for auth browser automation, Gmail polling, and test env setup                                                                                                        | Any auth test or E2E change                 |
| `apps/frontend/lib/auth/guards.ts`               | Server guards: `requireUser`, `requireNotOnboardedUser`, `requireOnboardedUser`, `redirectIfSignedIn`                                                                          | Route access or redirect changes            |
| `apps/frontend/lib/query/query-client.ts`        | Global `UNAUTHORIZED` handler that redirects to sign-in with the `session_expired` notice                                                                                      | Expired-session behavior changes            |
| `apps/frontend/app/providers/query-provider.tsx` | Provides the query client and clears its cache when the signed-in user changes                                                                                                 | Sign-out or account-switch changes          |
| `apps/backend/src/middleware/auth.ts`            | `requireClerkAuth`: reads the Clerk session and answers a missing one with a 401 `UNAUTHORIZED` error. `requireClerkAuthOrRedirect` redirects instead, for the GitHub callback | Backend login check changes                 |

---

## 4. Data Flow

### 4.1 Domain Split

- `flows/README.md`: email/password sign-in, sign-up verification, forgot-password, Client Trust
- `sso/README.md`: OAuth start, callback, transfer handling, retired `/sso-continue`
- `testing/README.md`: auth smoke, real forgot-password E2E, helper topology

---

## 5. Component / Module Structure

```
docs/architecture/
├── README.md                  # Global architecture index
└── auth/
    ├── README.md              # This hub doc
    ├── changelog.md           # Auth hub history
    ├── adr/                   # Durable auth architecture decisions
    ├── flows/                 # Login / register / forgot-password
    │   ├── README.md
    │   ├── changelog.md
    │   └── adr/
    ├── sso/                   # OAuth callback / continuation
    │   ├── README.md
    │   ├── changelog.md
    │   └── adr/
    └── testing/               # Auth smoke / real auth / Gmail helpers
        ├── README.md
        ├── changelog.md
        └── adr/
```

---

## 6. Patterns & Conventions

### 6.1 Documentation Pattern

- Keep reusable auth flow/controller patterns in `flows/README.md`
- Keep OAuth-specific state machines in `sso/README.md`
- Keep test harnesses, env requirements, and inbox helpers in `testing/README.md`
- When a change spans multiple auth sub-systems, update all affected sub-docs and cross-link them here

---

## 7. Integration Points

| Domain                  | Relationship                                                                                         | Key Interface                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Middleware (`proxy.ts`) | Only sends a signed-in user on `/` to `/resumes`; it protects no route                               | `ROUTES.RESUMES`                                           |
| Server layouts, pages   | Decide who may see the auth pages, onboarding and the app pages                                      | `apps/frontend/lib/auth/guards.ts`                         |
| Onboarding              | After sign-up, user is sent to onboarding                                                            | `config.auth.afterSignUpUrl`                               |
| Resumes page            | After sign-in, user is sent to the page they came from, or to `/resumes` unless the env overrides it | `config.auth.afterSignInUrl`                               |
| Main navigation         | Its account menu opens Clerk's account window and signs the user out                                 | `apps/frontend/app/components/app-nav/account/`            |
| Frontend E2E            | Playwright exercises auth pages and route guards in a real browser                                   | `apps/frontend/playwright.config.ts`, `apps/frontend/e2e/` |

---

## 8. Implementation Status

### Phase 1: Core Auth (Complete)

- [x] Email/password sign-in (`/login`)
- [x] Email/password sign-up with OTP verification (`/register`)
- [x] Forgot password flow
- [x] Google OAuth sign-in
- [x] Apple OAuth sign-in
- [x] Google OAuth sign-up
- [x] Apple OAuth sign-up
- [x] SSO callback (Clerk's `HandleSSOCallback` with our `useSSOCallback` handlers)
- [x] Retired SSO continue route redirects to `/register`
- [x] `decorateUrl` in all `finalize()` and `setActive()` calls
- [x] Route access moved from `proxy.ts` matchers to server layout guards (2026-11-06)
- [x] Global expired-session redirect with a login notice (2026-11-06; the redirect and the notice were not exercised together, and a signed-in user is bounced away from `/login`)
- [x] Backend login check answers 401 `UNAUTHORIZED` instead of redirecting (2026-11-09; checked with a bad bearer token and a forced 401, not with a naturally rejected session)
- [x] Finished users are sent to `/resumes`, and the account menu opens Clerk's account window (2026-12-27; not exercised in a browser)

- [x] Each app page checks access itself (2026-12-27; only the signed-out redirect was checked)

### Phase 2: Hardening (Pending)

- [ ] Close onboarding to finished users again with `requireNotOnboardedUser`, once "New resume" has its own flow
- [ ] Report a failed account deletion to Clerk: `apps/backend/src/utils/clerk.ts` only logs a failed delete, so Clerk does not send the webhook again and the user's data stays
- [ ] Guard the other routes: `app/test/page.tsx` has no guard since the matchers were removed

- [ ] Terms of Service acceptance enforced for SSO sign-up (currently bypassed — handle via Clerk dashboard "Legal acceptance" or onboarding)
- [ ] Phone number collection if required by instance settings
- [ ] Clerk first/last-name settings remain optional or disabled

---

## 9. Risks & Mitigations

| Risk                                                   | Mitigation                                                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Auth guidance grows too large to retrieve reliably     | Keep flows, SSO, and testing in separate sub-docs with a stable hub                  |
| OAuth behavior and password flows drift apart in docs  | Link all auth entry points back to this hub and update cross-doc references together |
| Test helper history overwhelms implementation guidance | Keep test setup and E2E history isolated in `testing/README.md`                      |

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Architecture decisions:** [adr/](adr/)
