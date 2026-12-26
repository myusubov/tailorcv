# AUTH Flows

> Email/password sign-in, sign-up verification, forgot-password, and the local controller/view boundaries that support them.

---

## 1. Core Philosophy

- Route components stay thin and select between local controllers or views
- Flow hooks own Clerk orchestration and auth state transitions
- Presentational auth views receive render-safe props only

---

## 2. Architecture Overview

### 2.1 Covered Journeys

- `/login`
- `/register`
- registration email verification
- `/forgot-password`

### 2.2 Login / Register / Reset Map

```
/login
  page.tsx -> use-login-flow.ts -> LoginFormView / VerificationView

/register
  page.tsx -> RegisterForm -> use-register-flow.ts -> RegistrationVerificationView

/forgot-password
  page.tsx -> use-forgot-password-flow.ts
           -> ForgotPasswordEmailEntry -> EmailEntryView
           -> ForgotPasswordReset -> ResetPasswordView
```

---

## 3. Key Files & Entry Points

| File                                                                                | Purpose                                                                                                                   | When to Read                                                 |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `apps/frontend/app/(auth)/login/page.tsx`                                           | Thin login route controller that switches between password sign-in and Client Trust verification views                    | Any login page composition change                            |
| `apps/frontend/app/components/auth/login/use-login-flow.ts`                         | Login controller hook — Clerk sign-in orchestration, auth notices, Client Trust, and SSO start handlers                   | Any login behavior or redirect change                        |
| `apps/frontend/app/components/auth/login/login-form-view.tsx`                       | Presentational login form with browser field semantics and the watched-email recovery handoff                             | Login form structure, accessibility, or presentation changes |
| `apps/frontend/app/components/auth/register/register-form.tsx`                      | Register controller that shows the sign-up form or the code step inside one `AuthCard`                                    | Any register change                                          |
| `apps/frontend/app/components/auth/register/use-register-flow.ts`                   | Register controller hook for email/password sign-up, SSO initiation, and OTP verification                                 | Register controller changes                                  |
| `apps/frontend/app/components/auth/register/register-terms-field.tsx`               | Controlled, accessible HeroUI terms agreement with independently reachable legal links                                    | Registration terms or Checkbox composition changes           |
| `apps/frontend/app/components/auth/registration-verification-view.tsx`              | Render-only email OTP verification view                                                                                   | Email verification UI changes                                |
| `apps/frontend/app/(auth)/forgot-password/page.tsx`                                 | Thin forgot-password route controller that selects the active flow step                                                   | Forgot-password page composition changes                     |
| `apps/frontend/app/components/auth/forgot-password/use-forgot-password-flow.ts`     | Forgot-password page controller hook that owns Clerk reset state, one-shot email prefill cleanup, and the resend cooldown | App-layer forgot-password controller changes                 |
| `apps/frontend/app/components/auth/forgot-password/forgot-password-email-entry.tsx` | Local email-step form controller that owns RHF wiring for the forgot-password entry step                                  | Forgot-password form-structure changes                       |
| `apps/frontend/app/components/auth/forgot-password/forgot-password-reset.tsx`       | Local reset-step form controller that owns RHF wiring for code verification / password reset UI                           | Forgot-password form-structure changes                       |
| `apps/frontend/app/components/auth/forgot-password/email-entry-view.tsx`            | Presentational recovery email form                                                                                        | Forgot-password email-entry presentation changes             |
| `apps/frontend/app/components/auth/forgot-password/reset-password-view.tsx`         | Presentational reset-code and new-password steps                                                                          | Reset-step presentation changes                              |
| `apps/frontend/app/components/auth/auth-card.tsx`                                   | Page shell of every auth screen: logo link, title, form slot and artwork                                                  | Auth layout, logo or heading changes                         |
| `apps/frontend/app/components/auth/auth-code-input.tsx`                             | The 6-digit code boxes used by all three code steps                                                                       | Code input changes                                           |
| `apps/frontend/app/components/auth/auth-social-actions.tsx`                         | Google and Apple buttons and the "or" line, shared by login and registration                                              | Social button changes                                        |
| `apps/frontend/app/components/auth/password-input.tsx`                              | Password input with a show/hide button, shared by all three forms                                                         | Password field changes                                       |
| `apps/frontend/app/(auth)/layout.tsx`                                               | Redirects a signed-in user away                                                                                           | Auth guard changes                                           |
| `apps/frontend/public/images/auth/auth-artwork.webp`                                | Decorative artwork beside every auth form                                                                                 | Auth artwork changes                                         |
| `apps/frontend/public/brand/tailorcv-mark-*.svg`                                    | Primary, inverse, and monochrome variants of the TailorCV mark                                                            | Auth logo geometry, color, or contrast changes               |
| `apps/frontend/lib/config/constants.ts`                                             | Stable public paths for the shared logo variants                                                                          | Adding or renaming brand assets                              |
| `apps/frontend/lib/auth/clerk-flow.ts`                                              | Small Clerk-status decision helpers for login and forgot-password custom flows                                            | Auditing or changing Clerk state handling                    |
| `apps/frontend/lib/schemas/auth.ts`                                                 | Zod schemas: login, register, forgotPassword, and resetPassword                                                           | Adding/changing form fields                                  |

---

## 4. Data Flow

### 4.1 Email Sign-Up Verification Flow

```mermaid
sequenceDiagram
    participant U as User
    participant R as Register Page
    participant V as Code step (useRegisterFlow)

    U->>R: Submit email/password form
    R->>R: signUp.password() → verifications.sendEmailCode()
    R->>V: Show OTP input
    U->>V: Enter OTP
    V->>V: signUp.verifications.verifyEmailCode()
    V->>V: signUp.finalize({ navigate: decorateUrl }) → /onboarding
```

### 4.2 Forgot-Password Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as /forgot-password
    participant C as Clerk SignIn

    U->>F: Submit email address
    F->>C: signIn.create({ identifier })
    F->>C: resetPasswordEmailCode.sendCode()
    F->>F: Start in-memory resend cooldown
    U->>F: Enter reset code
    F->>C: resetPasswordEmailCode.verifyCode({ code })
    C-->>F: status = needs_new_password
    U->>F: Submit new password
    F->>C: resetPasswordEmailCode.submitPassword({ password })
    alt sign-in complete
        F->>C: signIn.finalize({ navigate: decorateUrl })
    else needs_second_factor
        F-->>U: Show MFA-required message
    end
```

---

## 5. Component / Module Structure

```
app/components/auth/
├── auth-card.tsx                      # Shared page shell
├── auth-artwork.tsx                   # Artwork, also used by onboarding
├── auth-code-input.tsx                # Shared 6-digit code boxes
├── auth-social-actions.tsx            # Shared Google/Apple buttons
├── password-input.tsx                 # Shared password input
├── registration-verification-view.tsx # Sign-up code step
├── login/
│   ├── use-login-flow.ts
│   ├── login-form-view.tsx
│   └── verification-view.tsx
├── register/
│   ├── use-register-flow.ts
│   ├── register-form.tsx
│   ├── register-form-view.tsx
│   ├── register-fields.tsx
│   └── register-terms-field.tsx
└── forgot-password/
    ├── use-forgot-password-flow.ts
    ├── forgot-password-email-entry.tsx
    ├── forgot-password-reset.tsx
    ├── email-entry-view.tsx
    └── reset-password-view.tsx
```

---

## 6. Patterns & Conventions

### 6.1 finalize() with decorateUrl

```typescript
await signUp.finalize({
  navigate: async ({ session, decorateUrl }) => {
    if (session?.currentTask) return;
    const url = decorateUrl(config.auth.afterSignUpUrl);
    if (url.startsWith('http')) {
      window.location.href = url;
    } else {
      router.push(url);
    }
  },
});
```

### 6.2 Forgot-Password State Progression

```typescript
await signIn.create({ identifier: emailAddress });
await signIn.resetPasswordEmailCode.sendCode();

const verifyResult = await signIn.resetPasswordEmailCode.verifyCode({ code });
if (verifyResult.error) {
  // Render the returned ClerkError via getClerkErrorMessage()
}

if (signIn.status === 'needs_new_password') {
  // Show the new-password form only after Clerk advances to this state.
}

const passwordResult = await signIn.resetPasswordEmailCode.submitPassword({
  password,
  signOutOfOtherSessions: true,
});
if (passwordResult.error) {
  // Render the returned ClerkError via getClerkErrorMessage().
} else if (signIn.status === 'complete') {
  await signIn.finalize({ navigate: decorateUrl });
} else if (signIn.status === 'needs_second_factor') {
  // Surface an explicit MFA-required state.
}
```

The code-verification handler advances only when Clerk reports
`needs_new_password`. Any other successful response remains on the code step;
the current implementation does not yet surface a dedicated unexpected-status
message at this boundary.

### 6.3 Login Client Trust vs MFA

```typescript
if (signIn.status === 'needs_client_trust') {
  await signIn.mfa.sendEmailCode();
}
```

- `needs_client_trust`: trusted-device verification for password sign-in; use `signIn.mfa.sendEmailCode()` / `signIn.mfa.verifyEmailCode()`
- `needs_second_factor`: account-level MFA; do not route this through the Client Trust email-code UI unless the product adds dedicated MFA support

### 6.4 Login Redirect Context

```typescript
router.push(buildLoginUrl({ reason: 'second_factor_required' }));
```

- `primary_required`: OAuth is not the account's primary sign-in method here
- `second_factor_required`: Clerk requires MFA / email-code verification after password sign-in
- `reset_password_required`: Clerk requires a password reset before sign-in can complete

### 6.5 Register Password Rules

Registration has one password field of at least 8 characters, checked by
`registerSchema` before Clerk submission. There is no confirm field: the show
button lets people check what they typed. Forgot-password still asks for the new
password twice, and one button there shows or hides both fields. No form trims
passwords, because spaces are part of what the user chose.

The verification screen's change-email action calls `signUp.reset()` before
returning to the form. A returned or thrown reset failure leaves verification
active and reports the Clerk failure through a HeroUI danger toast so the UI
never claims that Clerk abandoned the pending attempt when it did not.

### 6.6 Shared Auth Card

Every auth screen, including the code and new-password steps, renders inside
`AuthCard`: one centered card with the form on one side and decorative artwork
on the other. Below the `md` breakpoint the artwork becomes a short strip above
the form. The card owns the page's only level-one heading at every width.

- Each route renders one `AuthCard` for all of its steps and swaps the content,
  so moving between steps does not replay the entrance animation.
- The logo tile links home and uses the inverse mark on `bg-landing-action`, not
  `bg-accent`: the accent is pale pink in dark mode, where the white mark would
  not show.
- The `.auth-card` rule in `globals.css` gives fields a visible border, because
  fields and card share the same white. HeroUI resolves the field width, hover
  and focus tokens on `:root`, so the rule sets each one again.
- The card has one CSS entrance animation, turned off for reduced motion.

### 6.7 Shared Auth Controls

`AuthCodeInput`, `AuthSocialActions` and `PasswordInput` hold the markup the
routes share. They own no Clerk or form state: flow hooks pass handlers through
the views, and the field label and error stay in each form.

- Each form sets its own `autoComplete` value: `current-password` on login,
  `new-password` on registration and forgot-password.
- `PasswordInput` turns spellchecking off, because a password shown as plain
  text can be sent to the browser's cloud spellchecker.
- The registration links to `/terms` and `/privacy` open in a new tab, so a
  half-filled form is not lost. The pages are described in
  [ui/README.md](../../ui/README.md).

### 6.8 Password-Recovery Email Privacy

`ResetPasswordView` masks the submitted email with `maskdata` before including
it in verification and new-password guidance. The flow hook retains the real
email because Clerk resend calls still require the active reset attempt; only
the user-facing description receives the masked value.

### 6.9 In-Memory Resend Cooldown

After Clerk successfully sends the initial reset code,
`useForgotPasswordFlow()` records one absolute resend-availability timestamp in
React state and initializes the visible remaining seconds. A dependent effect
recalculates the countdown from that timestamp every second and clears both
values when the cooldown expires.

The cooldown is deliberately not persisted. Reloading `/forgot-password`
restarts the local flow at email entry, so restoring only the timer would not
restore a usable Clerk reset attempt or verification screen. Clerk remains the
authoritative security rate limiter if a reload or other client-controlled action
discards this UI state.

`handleResend()` rejects calls while the timestamp is still in the future or a
resend request is already pending. A successful resend renews the full cooldown
and shows confirmation feedback; a failed resend leaves both cooldown values
`null` so the user can retry. The route passes `remainingSeconds` through the
reset controller to `ResetPasswordView`, which disables the resend control and
renders either the countdown, the pending-request state, or the available action.

### 6.10 Fresh Forgot-Password Attempts

The route does not resume a Clerk password-reset attempt after its local React
state has been discarded. It always renders the email-entry step after a reload.
Before submitting that email, `handleEmailSubmit()` calls `signIn.reset()` and
then creates a new Clerk sign-in attempt, preventing a persisted
`needs_new_password` status from silently restoring the password-entry screen.

Choosing **Use a different email** also attempts to reset Clerk before returning
to email entry. Local email, code, and cooldown state are cleared even when that
best-effort reset reports or throws an error; the next email submission retries
the reset before creating its fresh attempt.

### 6.11 Toast-Only Auth Flow Feedback

The login, registration, and forgot-password flows report Clerk and flow-level
failures through HeroUI toasts owned by their controller hooks. Registration
uses the same feedback surface during email-code verification, so its OTP view
contract does not carry a separate `globalError` value or an inline error
surface. React Hook Form and Zod validation errors remain inline
beside their corresponding fields because they identify input the user can
correct directly.

Registration verification failures use the standard toast duration while the
active OTP screen remains mounted for correction or retry. Controllers that
classify an outcome as terminal can opt into persistent toasts so the
explanation remains available until the user dismisses it.

### 6.12 Login-To-Recovery Email Handoff

`LoginFormView` watches the current email field and adds it to the forgot-password
link as an encoded `email` query parameter. On `/forgot-password`,
`useForgotPasswordFlow()` exposes that value as a one-shot form prefill and removes
only the `email` parameter with `router.replace()`. The mounted local RHF
controller receives the prefill before the cleaned search params propagate and
retains its field value after the query disappears.

This keeps the email out of the visible URL after initialization while preserving
unrelated query parameters. If the user later returns from the active reset flow,
the email controller remounts without the already-consumed prefill, so the old
login email is not restored. Query parsing and cleanup remain inside the feature
flow hook, while the route only selects the active controller.

---

## 7. Integration Points

| Domain         | Relationship                                                                                        | Key Interface                |
| -------------- | --------------------------------------------------------------------------------------------------- | ---------------------------- |
| Server layouts | `(auth)/layout.tsx` redirects a signed-in user away from the auth pages; `proxy.ts` has no matchers | `redirectIfSignedIn`         |
| Resumes page   | After sign-in, user is sent to the page they came from, or to `/resumes`                            | `getReturnUrl()`             |
| Onboarding     | After sign-up, user is sent to onboarding                                                           | `config.auth.afterSignUpUrl` |
| SSO            | OAuth flows can redirect back into login with `auth_reason` context                                 | `buildLoginUrl()`            |

---

## 8. Implementation Status

- [x] Login controller/view split
- [x] Register controller/view split
- [x] Registration code step owned by `useRegisterFlow()` with a render-only view
- [x] Forgot-password controller/view split
- [x] Clerk status helper coverage for login and forgot-password
- [x] One shared `AuthCard` for login, registration, forgot-password and their code steps (2026-12-25; see the changelog for what was checked)
- [x] Masked email context in password-recovery verification and password entry
- [x] In-memory resend timestamp and ticking countdown state
- [x] Success feedback after Clerk confirms a reset-code resend
- [x] Cooldown-aware resend disabling, successful renewal, failure retry, and duplicate-request protection
- [x] Fresh Clerk reset attempt before a new email submission and when abandoning the active flow
- [x] Clerk reset before registration email correction; fresh social entry delegates directly to `signUp.sso()`
- [x] Toast-only login, registration, and forgot-password flow feedback with inline field validation retained
- [x] Login email handoff into forgot-password with immediate query cleanup
- [x] Reset-code status gate before password entry and other-session sign-out after password replacement

---

## 9. Risks & Mitigations

| Risk                                                          | Mitigation                                                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Client Trust incorrectly handled as generic second factor     | Treat `needs_client_trust` as its own Clerk state and use `signIn.mfa.*` email-code APIs                           |
| Forgot-password silently stalls after successful Clerk calls  | Treat returned `{ error }` payloads and unexpected post-submit statuses as first-class UI states                   |
| Successful code verification returns an unexpected status     | Keep the code step active and report the explicit status through a HeroUI danger toast                             |
| In-memory cooldown is mistaken for security enforcement       | Treat the countdown as mounted-flow feedback and leave authoritative abuse protection to Clerk                     |
| Reload leaves Clerk's prior reset attempt available locally   | Ignore status restoration, reset Clerk before the next email submission, and restart the local flow at email entry |
| Duplicate reset-code requests overlap                         | Disable the view while pending and guard both active cooldown and in-flight state inside the flow hook             |
| Terminal reset outcome disappears before it can be understood | Keep terminal HeroUI error toasts visible until the user dismisses them                                            |
| Registration returns to email entry without clearing Clerk    | Require a successful `signUp.reset()` before leaving the OTP screen                                                |
| View files start re-owning RHF setup                          | Keep RHF/schema wiring in flow hooks or local controllers, not render-only view files                              |

---

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Active architecture decision:** [ADR 0002: Keep UI Resend Cooldown In Memory](adr/0002-keep-ui-resend-cooldown-in-memory.md)
- **Superseded decision:** [ADR 0001: Use Session Storage For UI Resend Cooldown](adr/0001-use-session-storage-for-ui-resend-cooldown.md)
- Historical domain-level entries may also live in the parent changelog.
