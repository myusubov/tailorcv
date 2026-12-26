# AUTH SSO

> Google and Apple OAuth start flows, Clerk callback handling, transfer logic, and retired `/sso-continue` guard behavior.

---

## 1. Core Philosophy

- Treat OAuth as a separate state machine from password auth
- Let Clerk's `HandleSSOCallback` finish the sign-in; our hook only decides where the visitor goes next
- Fail closed on public callback and retired continuation routes
- Keep OAuth start pages thin and put Clerk orchestration in hooks

---

## 2. Architecture Overview

```
User clicks "Continue with Google/Apple"
  -> login: signIn.create({ strategy, redirectUrl, actionCompleteRedirectUrl }), then we open the provider's page
  -> register: signUp.sso({ strategy, redirectCallbackUrl, redirectUrl })
  -> /sso-callback
  -> <HandleSSOCallback> finalizes, or transfers between sign-in and sign-up
  -> useSSOCallback() handlers
     -> navigateToApp: new user to /onboarding, others to the page they came from or /resumes
     -> navigateToSignIn: /login with auth_reason
     -> navigateToSignUp: /register with an error toast
  -> useSSOCallback() effect: nothing to finish -> /login

/sso-continue
  -> redirect('/register') defensive route only
```

---

## 3. Key Files & Entry Points

| File                                                                 | Purpose                                                                                                                           | When to Read                     |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `apps/frontend/app/components/auth/sso-callback/use-sso-callback.ts` | The three navigation handlers for `HandleSSOCallback`, and the check that sends a visitor with nothing to finish to login         | Any SSO flow change              |
| `apps/frontend/app/sso-callback/page.tsx`                            | Renders `HandleSSOCallback` with a spinner, and an error with **Back to login** after 10 seconds                                  | SSO page changes                 |
| `apps/frontend/lib/auth/return-url.ts`                               | `getReturnUrl` (a safe path from `redirect_url`, or the default), `keepReturnUrl`, `buildSSOCallbackUrl` and `isLoginSSOCallback` | Changes to where login leads     |
| `apps/frontend/app/components/auth/login/use-login-flow.ts`          | Login provider start through `signIn.create()`                                                                                    | Login OAuth-entry changes        |
| `apps/frontend/app/components/auth/register/use-register-flow.ts`    | Registration password/OTP controller and direct `signUp.sso()` provider initiation                                                | Registration OAuth-entry changes |
| `apps/frontend/app/(auth)/sso-continue/page.tsx`                     | Retired continuation route that redirects to registration                                                                         | Defensive route behavior changes |
| `apps/frontend/lib/auth/login-auth-reason.ts`                        | Fallback reason codes and `/login` notice mapping for incomplete OAuth sign-in                                                    | OAuth fallback UX changes        |
| `apps/frontend/proxy.ts`                                             | Clerk middleware — no route matchers; only redirects a signed-in user on `/`                                                      | Root redirect changes            |

---

## 4. Data Flow

### 4.1 SSO Sign-In/Sign-Up Flow

```mermaid
sequenceDiagram
    participant U as User
    participant L as Login/Register Page
    participant O as OAuth Provider
    participant CB as /sso-callback
    participant C as HandleSSOCallback
    participant Hook as useSSOCallback

    U->>L: Click "Continue with Google"
    alt Login social button
        L->>L: signIn.create({ strategy, redirectUrl })
        L->>O: Open externalVerificationRedirectURL
    else Register social button
        L->>O: signUp.sso({ redirectCallbackUrl: '/sso-callback', redirectUrl })
    end
    O-->>CB: Redirect after OAuth
    CB->>C: Render with the hook's handlers
    alt Finished, transferred or already signed in
        C->>Hook: navigateToApp
    else Sign-in needs another step
        C->>Hook: navigateToSignIn
    else Sign-up is missing requirements
        C->>Hook: navigateToSignUp
    else Nothing to finish
        Hook->>U: /login
    end
```

---

## 5. Component / Module Structure

```
app/components/auth/
└── sso-callback/
    └── use-sso-callback.ts
```

---

## 6. Patterns & Conventions

### 6.1 SSO Initiation (Login)

```typescript
const { error } = await signIn.create({
  strategy: 'oauth_google',
  redirectUrl: buildSSOCallbackUrl(),
  actionCompleteRedirectUrl,
});
window.location.href =
  signIn.firstFactorVerification.externalVerificationRedirectURL.href;
```

- Do not switch login back to `signIn.sso()`. See [ADR 0001](adr/0001-start-login-oauth-with-signin-create.md).
- `buildSSOCallbackUrl()` carries two values through the provider: `redirect_url`, the page to
  return to, and `intent=signIn`, which `HandleSSOCallback` reads. Without `intent`, an old
  unfinished sign-up sends a cancelled login to the sign-up page.
- Failures show a HeroUI toast.

### 6.2 SSO Initiation (Register Social Buttons)

```typescript
const { error } = await signUp.sso({
  strategy: 'oauth_google',
  redirectCallbackUrl: '/sso-callback',
  redirectUrl: config.auth.afterSignUpUrl,
});
```

Registration delegates provider navigation directly to Clerk's native
`signUp.sso()` operation. Unknown users complete as sign-up, while existing users
transfer to sign-in through `/sso-callback`. Returned or thrown SSO failures use
the register flow's HeroUI toast path. `signUp.reset()` is reserved for an
explicit restart of the password/OTP flow, such as changing the email during
verification; it is not a prerequisite for fresh social entry.

### 6.3 OAuth Fallback Redirect Context

```typescript
router.replace(buildLoginUrl({ reason: 'primary_required' }));
```

- `primary_required`: OAuth is not the account's primary sign-in method here
- `second_factor_required`: Clerk requires a second step after password sign-in
- `reset_password_required`: Clerk requires a password reset before sign-in can complete

### 6.4 Return Page

`getReturnUrl()` reads `redirect_url`, which Clerk's `auth.protect()` adds when it sends a
visitor to login. Anyone can write that parameter, so only a path on our own site is used.
Compare protocol and host, not `url.origin`: a `blob:` URL reports the origin of the URL
inside it. Password login uses the same function, and `keepReturnUrl()` keeps the parameter
when the callback sends the visitor back to login.

---

## 7. Integration Points

| Domain                  | Relationship                                                                                                         | Key Interface                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Login                   | OAuth callback can send users back to `/login` with context                                                          | `buildLoginUrl()`            |
| Onboarding              | OAuth sign-up finalization lands here                                                                                | `config.auth.afterSignUpUrl` |
| Resumes page            | OAuth sign-in lands here when there is no page to return to                                                          | `config.auth.afterSignInUrl` |
| Middleware (`proxy.ts`) | No public-route list exists since 2026-11-06; the retired `/sso-continue` page still redirects to `/register` itself | `redirect('/register')`      |

---

## 8. Implementation Status

- [x] Google OAuth sign-in
- [x] Apple OAuth sign-in
- [x] Google OAuth sign-up
- [x] Apple OAuth sign-up
- [x] Callback finished by Clerk's `HandleSSOCallback` (2026-12-27; Google and Apple login checked by hand, no automated test)
- [x] Login returns to the page the visitor came from (2026-12-27)
- [x] Missing sign-up requirements go to `/register` with an error toast
- [x] Retired `/sso-continue` redirect route
- [x] Direct-navigation guard for `/sso-callback`

---

## 9. Risks & Mitigations

| Risk                                                                                         | Mitigation                                                                                                                                 |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| A login provider click does nothing after an abandoned attempt                               | Start login with `signIn.create()`, which always creates a new attempt ([ADR 0001](adr/0001-start-login-oauth-with-signin-create.md))      |
| Clerk still requires first/last name after app removal                                       | The visitor goes to `/register` with an error toast; update the Clerk dashboard so account names are optional or disabled                  |
| Cancelled registration provider state leaks into the next attempt                            | Keep direct `signUp.sso()` aligned with Clerk's current contract and manually verify same-provider and cross-provider cancellation retries |
| `HandleSSOCallback` calls no handler when there is nothing to finish, so the page would hang | `useSSOCallback` checks once and redirects to `/login`                                                                                     |
| `HandleSSOCallback` hides Clerk's error when the last step fails                             | After 10 seconds the page shows an error with **Back to login**                                                                            |
| The check runs again after a finished sign-in and pulls the user back to login               | The `hasChecked` ref allows it only once                                                                                                   |
| `redirect_url` points to another site                                                        | `getReturnUrl()` accepts only paths on our site                                                                                            |
| Direct navigation to `/sso-continue`                                                         | Redirect to `/register`; the continuation form has been retired                                                                            |

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Architecture decisions:** [adr/](adr/)
- Historical domain-level entries may also live in the parent changelog.
