# ADR 0001: Use Clerk's Account Window for Account Management

- **Status:** Accepted
- **Date:** 2026-12-27
- **Domain:** `docs/architecture/auth/`
- **Related changelog entry:** [changelog.md](../changelog.md), "Finished Users Go to `/resumes`, and Accounts Are Managed in Clerk's Window"

---

## Context

TailorCV builds its own sign-in, sign-up and password recovery screens. Signed-in
users also need to change email addresses, the password and connected accounts, and to
delete the account. Those screens did not exist for them in production.

## Decision

Clerk's prebuilt account window owns account management. The app builds only the way
in: a button in the main navigation opens our own small menu, and its **Manage account**
action calls `clerk.openUserProfile()`.

Our menu keeps what belongs to the app: the theme choice, who is signed in, and
**Sign out**, which calls `clerk.signOut()`. The window gets the app's colors from
`clerk-profile-appearance.ts`, which points at the theme's CSS variables.

Sign-in, sign-up and password recovery stay custom.

## Considered Alternatives

| Option                             | Tradeoff                                                                                                               |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Build our own account screens      | Full control over the look, but every email, password, session and deletion flow would have to be built and maintained |
| Clerk's `<UserButton />`           | Includes a menu, but its docs offer no way to replace the button, and the installed version's option is experimental   |
| Clerk's window behind our own menu | The button and menu match the app; the window's layout and wording stay Clerk's                                        |

## Consequences

- What the window offers depends on the Clerk dashboard. **Delete account** appears only when users are allowed to delete their accounts there.
- Changes made in the window reach the backend only through Clerk's webhooks.
- The Privacy Policy describes the path to deletion, so it must change if this entry point does.

## References

- `apps/frontend/app/components/app-nav/account/`
- `apps/backend/src/utils/clerk.ts`
- `apps/frontend/app/privacy/page.tsx`
- [UI README](../../ui/README.md)
