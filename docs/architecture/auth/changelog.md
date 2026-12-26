# Auth Changelog

> Chronological implementation history for Auth. Add new entries at the top.

---

## 2026-12-27

### App Pages Check Access Themselves

- **Decision:** The `(app)` layout no longer checks onboarding; see [ADR 0002](adr/0002-check-onboarding-in-each-page.md).
- **Problem:** `/resumes/[id]` had no navigation, because the layout's check would have locked out new users.
- **Solution:**
  1. **Pages — `apps/frontend/app/(app)/`**: `/resumes`, `/projects` and `/settings` call `requireOnboardedUser`. `/resumes/[id]` moved here from `(resume)/` and still calls `requireUser`.
  2. **Onboarding gate — `onboarding-gate.tsx`**: Calls `requireUser` for now; see the [onboarding changelog](../onboarding/changelog.md).
  3. **Passwords — `apps/frontend/lib/schemas/auth.ts`**: No longer trimmed, because spaces are part of the password the user chose.
- **Outcome:** Signed-out visits to `/onboarding` and `/resumes` end at `/login` (checked in a browser). Redirects for signed-in users were not checked. A password set earlier with spaces at its ends was saved without them, so that user must now type it without them.

### Finished Users Go to `/resumes`, and Accounts Are Managed in Clerk's Window

- **Decision:** Clerk's account window owns account management; see [ADR 0001](adr/0001-use-clerks-account-window.md).
- **Problem:** While `/resumes` had no page, every signed-in user was sent to `/onboarding`. Users also had no way to manage their account or sign out in production.
- **Solution:**
  1. **Redirects — `apps/frontend/lib/auth/guards.ts`, `apps/frontend/proxy.ts`, `apps/frontend/lib/config/env.ts`**: A signed-in user on an auth page or `/` goes to `/resumes`, and so does the default after sign-in. After sign-up it is still `/onboarding`.
  2. **Onboarding gate — `apps/frontend/app/components/onboarding/onboarding-gate.tsx`**: Runs `requireNotOnboardedUser` again; see the [onboarding changelog](../onboarding/changelog.md).
  3. **App pages — `apps/frontend/app/(app)/`**: `/resumes`, `/projects` and `/settings` exist, still empty, behind the layout's `requireOnboardedUser`.
  4. **Account menu — `apps/frontend/app/components/app-nav/account/`**: Opens Clerk's window in the app's colors and signs the user out; see the [UI changelog](../ui/changelog.md).
- **Outcome:** Not exercised in a browser. An environment that still sets `NEXT_PUBLIC_AFTER_SIGN_IN_URL` or `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` overrides the new default.

## 2026-12-24

### Resume Page Checks Sign-In Itself

- **Problem:** The resume route had its own layout only to run the sign-in check.
- **Solution:**
  1. **Page — `apps/frontend/app/(resume)/resumes/[id]/page.tsx`**: calls `requireUser` before reading the resume.
  2. **Removed — `apps/frontend/app/(resume)/layout.tsx`**.
- **Outcome:** The page still requires a signed-in user. The signed-out redirect was not checked, and no test covers it.

## 2026-12-23

### Session Handling Moved into the Shared Request Layer

- **Problem:** Each GitHub route repeated its own login check, and cached data could survive a sign-out without a page reload, so the next user in the same tab could see it.
- **Solution:**
  1. **Token check — `apps/frontend/lib/api/backend.ts`**: `backendRequest` returns 401 `UNAUTHORIZED` when there is no session token, so the routes no longer check for one and the data functions no longer take a `userId`.
  2. **Expired session — `apps/frontend/lib/query/query-client.ts`**: the redirect to `/login?auth_reason=session_expired` moved here from `QueryProvider`; its behavior is unchanged.
  3. **User change — `apps/frontend/app/providers/query-provider.tsx`**: clears the query cache when the signed-in user changes.
- **Outcome:** Switching users in one tab was not checked by hand, and no test covers it. The request conventions are in [code-patterns.md](../code-patterns.md).

---

## 2026-11-09

### Backend Login Check Answers 401 Instead of Redirecting

- **Problem:** `requireClerkAuth` called Clerk's `requireAuth()`, which answers an unauthenticated request with an HTTP redirect (Clerk's source: `response.redirect(signInUrl)`). The backend's own `UNAUTHORIZED` error below it was never reached for a rejected session, so the global handler in `QueryProvider` never saw the code.
- **Solution:**
  1. **Middleware — `apps/backend/src/middleware/auth.ts`**: `requireClerkAuth` reads the session with `getAuth(req)` (`clerkMiddleware()` in `server.ts` runs first) and forwards `AppError` 401 `UNAUTHORIZED` when there is no `userId`. Clerk's docs say not to use `requireAuth()` for API routes.
  2. **Dev bypass removed — `apps/backend/src/middleware/auth.ts`, `apps/backend/src/config/env.ts`**: The `DEV_AUTH_BYPASS` branch (the `x-dev-user-id` header and the dev user upsert) and the `DEV_AUTH_BYPASS` environment setting were deleted. The reason was not recorded.
  3. **Missing token — `apps/frontend/lib/api/client.ts`**: A missing Clerk token on the frontend's own side threw `Error('Authentication required')`, which `backendRequest` recognised by comparing the message text. `backendFetch` now throws a private `AuthRequiredError` and the catch uses `instanceof`; the result is unchanged (401 `UNAUTHORIZED`). `backendStream` still lets the error propagate.
- **Outcome:** A request to `POST /api/v1/auth/github/analyze` with an invalid bearer token returned `401` with `"code":"UNAUTHORIZED"` in the JSON body and no redirect. A forced backend 401 sent the browser to sign-in, then `(auth)/layout.tsx` sent the still-signed-in user on to `/resumes`. A naturally rejected token was not reproduced, so the two halves were not exercised together. No lint, typecheck or test was run.

---

## 2026-11-06

### Route Access Moves From Middleware to Server Layouts

- **Problem:** `proxy.ts` held public, auth and protected route matchers and, for every protected request, fetched the onboarding status from a Next route and redirected by whether a base resume existed.
- **Solution:**
  1. **Middleware — `apps/frontend/proxy.ts`**: Removed the matchers, the `redirect_url` login redirect and the status fetch. It now only redirects a signed-in user on `/` to `ROUTES.RESUMES`. The export became `config`, with the same matcher string.
  2. **Guards — `apps/frontend/lib/auth/guards.ts`**: `requireUser` (`auth.protect()`), `requireNotOnboardedUser`, `requireOnboardedUser` and `redirectIfSignedIn`.
  3. **Layouts — `apps/frontend/app/(auth)/layout.tsx`, `apps/frontend/app/onboarding/layout.tsx`**: The auth layout runs `redirectIfSignedIn`; the onboarding layout runs `requireNotOnboardedUser`.
  4. **Routes — `apps/frontend/lib/config/constants.ts`**: `ROUTES` holds the onboarding and resumes paths used by the guards and the middleware.
- **Outcome:** Only the auth pages and onboarding have an access check. `requireOnboardedUser` has no caller, and `/test` is unguarded. The owner's reason for removing the middleware matchers is not recorded, so no ADR was written. `guards.test.ts` covers the guards; it was not run.

### Global Expired-Session Redirect

- **Problem:** A 401 from any query or server action left the user on a page whose calls all fail, with a toast that disappears.
- **Solution:**
  1. **Handler — `apps/frontend/app/providers/query-provider.tsx`**: `QueryCache` and `MutationCache` `onError` send an error with code `UNAUTHORIZED` to `buildLoginUrl({ reason: 'session_expired' })` through `window.location.href`. A module-level flag stops repeat redirects; the full page load resets it.
  2. **Notice — `apps/frontend/lib/auth/login-auth-reason.ts`**: Added the `session_expired` reason: "Your session expired".
  3. **Caller — `apps/frontend/app/components/onboarding/github/github-step.tsx`**: Skips its toast for `UNAUTHORIZED`.
- **Outcome:** An `UNAUTHORIZED` result from a query or an action redirects to `/login` once. With the fake backend 401 used while testing, the user was still signed in with Clerk, so `(auth)/layout.tsx` sent them on to `/resumes` and the notice was not seen. The real backend 401 body for a rejected Clerk token is not confirmed to carry the code `UNAUTHORIZED`. No test covers the handler.

---

## 2026-04-07

### Auth Doc Split

- **Decision:** Split the oversized auth domain doc into a hub plus focused sub-docs for flows, SSO, and testing.
- **Problem:** `docs/architecture/AUTH.md` had grown to nearly 600 lines and mixed three distinct auth sub-systems, which reduced retrieval quality for both humans and AI and crossed the project's split threshold.
- **Solution:**
  1. **`docs/architecture/auth/README.md`**: Created a hub doc that keeps the high-level auth philosophy, status, and navigation.
  2. **`docs/architecture/auth/flows/README.md` + `docs/architecture/auth/sso/README.md` + `docs/architecture/auth/testing/README.md`**: Moved implementation details into focused sub-docs by concern.
  3. **`docs/architecture/README.md`**: Updated the architecture index so the new auth hub is the single entry point.
- **Outcome:** Auth documentation is now split by concern, below the effective retrieval threshold per file, and easier to update without mixing unrelated flow, SSO, and testing detail.
