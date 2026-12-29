# UI Changelog

> Chronological implementation and documentation history for the frontend UI system. Add new entries at the top.

---

## 2026-12-29

### Longer Retry Toasts, Centred Toast Icons and Live Edit Times

- **Problem:** A toast with **Retry** closed after 4 seconds, its icon sat above the middle of the text, and "Edited … ago" stayed as first shown while the page was open.
- **Solution:**
  1. **Retry toasts — `apps/frontend/lib/utils/error-toast.tsx`**: A toast that offers **Retry** stays 10 seconds.
  2. **Icons — `apps/frontend/app/globals.css`**: `.toast__indicator` is centred from 769px; on phones the action sits under the text, so the icon stays at the top.
  3. **Times — `apps/frontend/app/components/ui/relative-time.tsx`**: `RelativeTime` updates every minute, using `react-timeago` (see the [dependency changelog](../dependency-management/changelog.md)).
- **Outcome:** No lint, typecheck or tests were run. The Projects page and the repository picker still format their own times.

## 2026-12-27

### Search and Share Metadata, Icons and Page Titles

- **Problem:** Shared links had no picture, there was no canonical address, `robots.txt` or sitemap, and most tabs were titled only "TailorCV".
- **Solution:**
  1. **Defaults — `app/layout.tsx`, `lib/config/constants.ts`, `lib/config/env.ts`**: A `%s | TailorCV` title template and `metadataBase` on `SITE_URL`, always the production address. Preview deployments are `noindex`.
  2. **Crawlers — `app/robots.ts`, `app/sitemap.ts`, `proxy.ts`**: The sitemap lists the home page, Privacy and Terms. `.txt` and `.xml` skip Clerk.
  3. **Pictures — `app/opengraph-image.jpg`, `app/favicon.ico`, `app/apple-icon.png`**: The pleats design. The 16 and 32px favicon sizes drop the pleats, which turned muddy.
  4. **Titles — the pages in `(app)` and `onboarding`, and new `layout.tsx` files for the auth pages and `sso-callback`**: One `title` each.
- **Outcome:** Robots, sitemap and tags were checked on the dev site. Link preview bots that ask for `text/html` are redirected by the Clerk development instance. The production site does not have these changes yet.

### Projects Page, Card Skeletons and Errors Inside the Page

- **Problem:** `/projects` was empty, and page errors covered the navigation.
- **Solution:**
  1. **Projects — `apps/frontend/app/components/projects/list/`**: One card per analyzed repository. Main technologies are filled and related ones outlined; more than five collapse behind "+N more". The data comes from `GET /api/v1/analyses` (see the [pipeline changelog](../github-analysis/pipeline/changelog.md)).
  2. **Skeletons — `project-list-loading.tsx`, `resume-list-loading.tsx`**: HeroUI `Skeleton` inside the grid the real cards use.
  3. **Errors — `error-state.tsx`, `page-load-error.tsx`**: `placement="page"` keeps the card inside the page. `PageLoadError` replaces `ResumeLoadError` and serves the resume, Resumes and Projects pages. New picture: `cat-in-drawer.svg`.
  4. **Removed — `client-only-components.tsx`, `theme-toggle.tsx`, `dev-logout-button.tsx`, `dev-profile-button.tsx`, `ui/animated-error.tsx`**: The account menu replaces the buttons, and nothing used the last one.
- **Outcome:** Checked with sample data in light and dark mode and at phone width, not with real data. The Resumes page is in the [onboarding changelog](../onboarding/changelog.md). **Add project** and **Re-analyze** do nothing yet.

### Main Navigation and Account Menu

- **Decision:** Phones get a glass bar and desktops a solid sidebar. The icons are plain line icons that move, because illustrated characters in the navigation made the app look like a toy.
- **Problem:** The app had no navigation between Resumes, Projects and Settings, and no account menu.
- **Solution:**
  1. **Navigation — `apps/frontend/app/components/app-nav/`**: `AppNav` takes the current page from the address and shows a tapped item as current at once with `useOptimistic`. `PhoneBar` and `Sidebar` share the links in `nav-items.ts`.
  2. **Account menu — `app-nav/account/`**: A HeroUI `Popover` that opens over its button, with the theme choice, **Manage account** (Clerk's window, see the [auth ADR](../auth/adr/0001-use-clerks-account-window.md)) and **Sign out**.
  3. **Layout — `apps/frontend/app/(app)/layout.tsx`**: Renders the navigation and reserves its space.
  4. **Corner buttons — `apps/frontend/app/components/client-only-components.tsx`**: The theme button and the development account buttons are hidden on `(app)` pages.
  5. **Privacy Policy — `apps/frontend/app/privacy/page.tsx`**: Explains how to delete an account from the account menu, with email as the fallback.
- **Outcome:** Not viewed in the app. "New tailored resume" in the sidebar has no action yet. Whether Clerk's window offers deletion depends on a dashboard setting that was not checked.

## 2026-12-25

### One Error Page Component, With Its Own Pictures

- **Problem:** Error screens looked different from each other, and none had a picture or the brand.
- **Solution:**
  1. **Error page — `apps/frontend/app/components/ui/error-state.tsx`**: A centered card over the `.brand-backdrop` gradient, with the brand, an optional `image`, `details`, a link `action` and retry. It covers the whole window. The unused back button is removed.
  2. **Pictures — `apps/frontend/public/images/errors/`**: `cat-on-resume.svg` (load error), `empty-hanger.svg` (not found) and `snapped-thread.svg` (failed resume). Each is 376×220 and animates with CSS inside the file, only when motion is allowed.
  3. **Logo — `drawing-logo.tsx`, `logo-loader.tsx`, `brand-lockup.tsx`**: The mark drawing itself, a full-window loader built on it, and the mark beside the name.
- **Outcome:** The three resume error pages were checked in a browser. `app/error.tsx` and the GitHub onboarding errors get the new card without a picture and were not viewed.

### One Component per File

- **Decision:** A file holds one component. Parts used by one component sit with it in a folder named after the feature.
- **Problem:** Eleven files held two or three components, which made parts hard to find.
- **Solution:**
  1. **Landing — `apps/frontend/app/components/landing/hero/`, `rail/`, `tailoring/`**: Each section moved next to its private parts. `index.ts` exports the same names.
  2. **Elsewhere — `legal/`, `icons/github-icon.tsx`, `not-found/floating-orb.tsx`, `onboarding/`, `resume/`**: Same split. The unused Twitter and LinkedIn icons are deleted.
  3. **Shared values — `apps/frontend/lib/constants/motion.ts`, `lib/constants/github.ts`**: Hold the easing curve and the GitHub settings link that two files each needed.
- **Outcome:** Markup and behavior did not change. The landing, privacy, terms and 404 pages loaded without page errors; the repository picker and the finished resume were not opened.

### Archivo Loaded in the Root Layout, and One Artwork Component

- **Problem:** Four layouts and pages each switched on the headline font, and the auth artwork image was written out three times.
- **Solution:**
  1. **Font — `apps/frontend/app/layout.tsx`**: Declares Archivo next to Inter. `lib/fonts/archivo.ts` and its uses are removed.
  2. **Artwork — `apps/frontend/app/components/auth/auth-artwork.tsx`**: `AuthArtwork` is used by the auth card, the connect screen and the repository picker.
- **Outcome:** Every page now downloads Archivo, including the resume pages, which do not use it yet.

### Plum Theme and New Logo

- **Problem:** The green theme, the green and yellow landing palette and the old mark were replaced by a new brand look, and `ErrorState` used `destructive` color classes that the theme does not define.
- **Solution:**
  1. **Theme — `apps/frontend/app/globals.css`**: Sets a plum accent, warm neutrals and new status colors for light and dark. The `--landing-*` palette becomes a pale mat with plum actions, `--landing-thread-coral` becomes `--landing-stitch`, and `landing-on-mat` becomes `landing-on-dark`.
  2. **Logo — `apps/frontend/public/brand/`, `apps/frontend/app/favicon.ico`, `landing-logo.tsx`**: New mark in all three variants. `LandingLogo` takes `isOnDark` to pick the white one.
  3. **Landing — `apps/frontend/app/components/landing/`**: Sections, thread colours and buttons use the new palette. `three/logo-scene.ts` replaces `three/jacket-scene.ts` and shows the mark as a sewn patch that can be spun.
  4. **Error state — `apps/frontend/app/components/ui/error-state.tsx`**: Uses `danger` tokens.
- **Outcome:** The app and the landing page share one brand colour. No contrast check or browser check of the recoloured landing page is recorded.

### Privacy and Terms Pages

- **Problem:** The sign-up form asked people to accept Terms and a Privacy Policy that did not exist; both links were `#`. Google also expects a live app to link a real privacy policy from its homepage.
- **Solution:**
  1. **Pages — `apps/frontend/app/privacy/page.tsx`, `apps/frontend/app/terms/page.tsx`**: Plain-language text written from what the code stores and sends.
  2. **Layout — `apps/frontend/app/components/legal/`**: `LegalPage` renders the wordmark, page links, a contents list and one text column, and reuses the landing palette and footer.
  3. **Links — `apps/frontend/lib/config/constants.ts`, `site-footer.tsx`, `register-terms-field.tsx`**: Add `ROUTES.PRIVACY`, `ROUTES.TERMS` and `CONTACT_EMAIL`, and link both pages from the landing footer and the sign-up form.
  4. **Font — `apps/frontend/lib/fonts/archivo.ts`**: Moves Archivo out of `landing-fonts.ts`, so the auth and legal pages do not preload JetBrains Mono.
- **Outcome:** Both routes load in `next dev`. The top of the Privacy page was checked in headless Chromium at 390 and 1440 pixels wide; the Terms page was not viewed in a browser. The text has had no legal review. Account deletion is promised by email, because the app has no delete action.

### Canonical Tailwind Class Lint Rule

- **Problem:** Arbitrary values such as `h-[26rem]` kept appearing where Tailwind has a built-in class.
- **Solution:**
  1. **Rule — `eslint.config.mjs`**: Turns on `better-tailwindcss/enforce-canonical-classes` as a warning for the frontend. `rounded-*` is skipped, because the theme rescales radii.
  2. **Existing classes — landing sections and `apps/frontend/app/not-found.tsx`**: Rewritten to the built-in names at the same size, except the hero's file tags, which went from a 3px to a 4px radius.
- **Outcome:** ESLint reported no warnings in the frontend after the change. The rule misses some `px` values, such as `gap-[116px]`, on Tailwind 4.1.17.

## 2026-12-23

### Landing Page Redesigned as a Cutting Table

- **Decision:** Build the landing page's signature visuals with plain Three.js instead of React Three Fiber, because there are two self-contained scenes and neither needs React state per frame.
- **Problem:** The owner wanted a more distinctive landing page with stronger animation and 3D objects visitors can interact with. The pinned tailoring scene also needed a tall scroll spacer.
- **Solution:**
  1. **Hero — `hero.tsx`, `three/loom-scene.ts`, `three/cloth.ts`, `three/loom-shaders.ts`, `three/resume-print.ts`**: Threads, one colour per source file, weave into a simulated cloth resume. Threads start at their file tag, and the files light up their lines in turn until a visitor picks one. Visitors can also grab the cloth and pull its pins. Replaces `hero-pattern-sheet.tsx`.
  2. **Sections — `apps/frontend/app/components/landing/`**: `TapeSection` replaces the measurements table with a draggable tape measure, `StepsSection` sews the three steps together on scroll, `TailoringSection` lets visitors pick one of three jobs and re-orders the resume with GSAP Flip, `RulesSection` cuts each banned claim in two, and `RailSection` hangs the app's pages on a draggable rail. `get-reorder-offsets.ts` was deleted: the lists now re-render in their new order, so the reading order matches the screen. The needle in `StepsSection` sets `svgOrigin: '0 0'` so it turns around its eye, and the seam is measured again when the section's width or height changes.
  3. **Closing section — `final-cta.tsx`, `three/jacket-scene.ts`**: The logo as a sewn 3D jacket that can be spun.
  4. **Theme — `apps/frontend/app/globals.css`**: Replaces the pattern-paper tokens and the `landing-grid-paper`, `landing-dash-x` and `landing-dash-y` utilities with the cutting-table palette and `landing-mat`. `landing-display` is now condensed Archivo. The `landing-split-line` rule was removed with the last use of GSAP's SplitText.
  5. **Dependencies — `apps/frontend/package.json`**: Adds `three` and `@types/three` (see the [dependency changelog](../dependency-management/changelog.md)).
- **Outcome:** The first version passed typecheck, ESLint on the landing files, the frontend test suite and a production build, and its interactions were checked in headless Chromium with software rendering at 390, 1024 and 1440 pixels wide. Later fixes to the needle and seam, touch and keyboard use, dragging, resizing and the flat resume have no recorded browser check. Frame rate on real GPUs, Safari and Firefox are unchecked. Every `LANDING_ASSETS` slot is still a placeholder.

## 2026-12-01

### Landing Page Rebuilt Around the Real Product

- **Problem:** The landing page was a generic template with invented social proof, a pricing section, a refund FAQ and footer links to pages that do not exist, and it did not describe the GitHub analysis and tailoring flow or use the emerald brand.
- **Solution:**
  1. **Sections — `apps/frontend/app/components/landing/`**: The old components (navigation, problem, solution, GitHub feature, features grid, testimonials, pricing, FAQ, footer) were deleted. New sections: header, hero, analyzer measurements, three steps, a tailoring scene, writing rules, workspace pages, a HeroUI `Accordion` FAQ, a closing call to action and a footer. Planned features carry an `InProgressTag`.
  2. **Content — `landing-content.ts`**: Holds the sample repository, sample resume, sample job description, FAQ and the `LANDING_ASSETS` screenshot manifest. `AssetSlot` renders a placeholder until an entry gets a `src`, and outside production it shows the file to add and what to capture.
  3. **Theme — `apps/frontend/app/globals.css`, `app/page.tsx`**: Adds light-only `--landing-paper`, `--landing-sheet`, `--landing-ink`, `--landing-ink-muted`, `--landing-action`, `--landing-action-hover`, `--landing-mark`, `--landing-highlight` and `--landing-rule` tokens, the `landing-grid-paper`, `landing-dash-x`, `landing-dash-y` and `landing-display` utilities, and landing-scoped focus, reveal and accordion overrides. Archivo (with its width axis) and JetBrains Mono are loaded through `next/font` in `landing-fonts.ts` and scoped to the page.
  4. **Motion — `hero.tsx`, `hero-pattern-sheet.tsx`, `tailoring-scene.tsx`**: The hero plays one entrance timeline, and its chalk lines are measured with `offsetLeft`/`offsetTop` so entrance transforms do not skew them. The tailoring scene pins and scrubs on screens at least 1024px wide and 720px tall with motion allowed, and otherwise uses an Original/Tailored toggle. Both modes re-order items with `translateY` offsets from `get-reorder-offsets.ts`, so the DOM reading order never changes.
  5. **Routes — `apps/frontend/lib/config/constants.ts`**: Adds `ROUTES.LOGIN` and `ROUTES.REGISTER` for landing links.
- **Outcome:** The page describes only what the analyzer and the user stories support; the hero's chalk lines point to a controller, the Prisma schema and a CI workflow, which the analyzer reads or detects. The developer reported the page rendering in `next dev`; no typecheck, lint, test, build or cross-browser check is recorded. Screenshots are still placeholders.

## 2026-10-23

### Offline Banner and Full-Height Error State

- **Problem:** The app gave no sign that React Query had paused requests while the browser was offline, and `ErrorState` rendered at content height, so a page-level error did not fill the screen. GitHub error codes had no friendly messages.
- **Solution:**
  1. **Offline banner — `apps/frontend/app/components/ui/offline-banner.tsx`, `apps/frontend/app/layout.tsx`**: `OfflineBanner` reads React Query's `onlineManager` with `useSyncExternalStore`, assumes online on the server to avoid a hydration mismatch, and renders a fixed top `role="status"` bar; it is mounted beside the HeroUI Toast provider.
  2. **Error state — `apps/frontend/app/components/ui/error-state.tsx`**: Added `h-svh` so the view fills the small viewport height. The only caller is the GitHub onboarding step.
  3. **Messages — `apps/frontend/lib/utils/error-toast.tsx`**: Added friendly copy for `GITHUB_CONNECTION_REQUIRED`, `GITHUB_API_ERROR` and `GITHUB_APP_SUSPENDED` to `FRIENDLY_ERROR_MESSAGES`; `RATE_LIMIT_EXCEEDED` has no entry, so its server message is shown.
- **Outcome:** An offline browser shows a banner that matches the paused loading states, and page-level errors fill the screen. No component test, browser check, lint or typecheck result is recorded for this change.

## 2026-08-20

### Shared Error Toast Migrated to HeroUI Toast

- **Problem:** `showErrorToast` and `useActionMutation`'s default error path rendered through Sonner's `toast.error`, splitting the app's error-feedback surface from the HeroUI Toast provider used elsewhere.
- **Solution:**
  1. **Shared utility — `apps/frontend/lib/utils/error-toast.tsx`**: Imports `toast` from `@heroui/react` and calls `toast.danger`, mapping the retry action to `actionProps.children`/`onPress` and `duration` to `timeout`.
  2. **Mutation default — `apps/frontend/lib/hooks/use-action-mutation.ts`**: Imports `toast` from `@heroui/react` for its default error toast instead of `sonner`.
- **Outcome:** `showErrorToast` and default mutation error toasts render through HeroUI Toast; Sonner remains mounted in `app/layout.tsx` for other call sites per the existing coexistence rule until a full consolidation decision is made.

## 2026-08-14

### Reset-Password Card Field Treatment

- **Problem:** The reset code already used HeroUI's contrasting Card-surface treatment, but the new-password and confirmation inputs still used the default field variant on the same surface.
- **Solution:**
  1. **Consistent reset fields — `apps/frontend/app/components/auth/forgot-password/reset-password-view.tsx`**: Applies HeroUI's `secondary` variant to both password inputs so they follow the established reset-card OTP treatment.
  2. **UI contract — `docs/architecture/ui/README.md`**: Extends the surface-aware field rule to both `InputOTP` and password `Input` components.
- **Outcome:** Every interactive field on the reset Card uses the same distinguishable surface treatment in light and dark themes.

## 2026-08-13

### Forgot-Password CSS Motion and OTP Surface Treatment

- **Decision:** Keep forgot-password mount-only presentation in native CSS and use HeroUI's surface-appropriate `InputOTP` variant rather than changing global field tokens.
- **Problem:** Recovery views retained Framer Motion wrappers for deterministic entrance effects, and primary reset-code slots shared the Card's surface color with a transparent field border, making them effectively invisible until focus.
- **Solution:**
  1. **Semantic animation targets — forgot-password entry and reset views**: Replaces Motion wrappers with native elements and route-specific classes while preserving the existing entry, scale, and staggered vertical treatments.
  2. **Scoped timelines — `apps/frontend/app/globals.css`**: Adds the illustration, email-entry, reset-card, and item sequences and includes every target in the reduced-motion override.
  3. **Surface-aware OTP composition — `apps/frontend/app/components/auth/forgot-password/reset-password-view.tsx`**: Selects HeroUI's `secondary` variant so the slots use the contrasting `default` surface role inside the Card.
- **Outcome:** Forgot-password presentation no longer requires Framer Motion, reduced-motion users avoid decorative entrances, and reset-code slots remain perceivable before focus in both themes.

## 2026-08-11

### Register Entrance Animation CSS Migration

- **Decision:** Use CSS keyframes for the registration form and email-verification entrance sequences.
- **Problem:** Registration retained multiple Framer Motion wrappers for fixed mount-only opacity, translation, and scale effects after login had moved the same presentation concern into inspectable native CSS.
- **Solution:**
  1. **Semantic animation targets — register view components and `apps/frontend/app/components/auth/registration-verification-view.tsx`**: Replaces Motion wrappers with native elements and route-specific classes while preserving form and verification structure.
  2. **Scoped timelines — `apps/frontend/app/globals.css`**: Reuses shared form keyframes, adds dedicated illustration and verification treatments, preserves existing durations and delays, and honors reduced-motion preferences.
  3. **Ownership boundary — `docs/architecture/auth/flows/README.md`**: Records registration animation as a CSS presentation concern with no authentication-flow responsibility.
- **Outcome:** Registration retains its staggered form and verification entrances while removing Framer Motion from those static presentation paths.

### Login Entrance Animation CSS Migration

- **Decision:** Use CSS keyframes for the login form's fixed entrance sequence.
- **Problem:** The static login view used multiple Framer Motion wrappers for mount-only opacity, translation, and scale effects that developers wanted to inspect and replay together with browser animation tooling.
- **Solution:**
  1. **Semantic animation targets — `apps/frontend/app/components/auth/login/login-form-view.tsx`**: Replaces Motion wrappers with native elements and attaches existing or reusable classes to every animated region.
  2. **Reusable timelines — `apps/frontend/app/globals.css`**: Preserves the existing durations, delays, and offsets, keeps the illustration and mobile-logo entrances fade-only, and shares repeated vertical and fade keyframes while honoring reduced-motion preferences.
  3. **Ownership boundary — `docs/architecture/auth/flows/README.md`**: Records that fixed login entrance motion belongs to CSS rather than JavaScript animation wrappers.
- **Outcome:** The login form retains its existing staggered entrance while removing Framer Motion from this static presentation path.

## 2026-08-07

### Auth Brand Token Removal

- **Problem:** The authentication marketing panel duplicated the generated HeroUI theme with a separate `auth-brand` background and foreground pair.
- **Solution:**
  1. **Token removal — `apps/frontend/app/globals.css`**: Removes the custom auth brand variables and Tailwind mappings while retaining unrelated TailorCV decorative tokens.
  2. **Canonical consumers — `apps/frontend/app/components/auth/auth-brand-panel.tsx` and `apps/frontend/app/components/auth/login/login-brand-panel-content.tsx`**: Uses the existing `accent` role for the canvas and explicit white utilities for its intentional inverse content.
  3. **Theme boundary — `docs/architecture/ui/README.md` and `docs/architecture/ui/adr/0002-use-heroui-v3-semantic-color-tokens.md`**: Records that authentication branding does not own an additional palette.
- **Outcome:** The generated HeroUI theme remains the only application color contract used by the authentication panel.

### Exact HeroUI Generated Theme

- **Problem:** TailorCV's canonical HeroUI tokens still used a hand-authored hex palette and narrower theme selectors instead of the supplied generated theme contract.
- **Solution:**
  1. **Exact generated token values — `apps/frontend/app/globals.css`**: Replaces the HeroUI light and dark variables with the supplied OKLCH values, theme selectors, radii, transparent field borders, and Inter font assignment while retaining separately namespaced TailorCV decorative tokens.
  2. **Contract record — `docs/architecture/ui/README.md` and `docs/architecture/ui/adr/0002-use-heroui-v3-semantic-color-tokens.md`**: Records that the canonical base palette now follows the supplied generated HeroUI theme verbatim.
- **Outcome:** HeroUI components and semantic Tailwind utilities now resolve from the supplied light and dark theme values across class-based and `data-theme` selectors.

### HeroUI Secondary Chip Color Treatment

- **Problem:** HeroUI 3.2.3 documents `secondary` Chips as bordered, but its shipped `.chip--secondary` rule is empty and its color rules change only the foreground, so changing a default Chip's semantic color does not change the rest of its visual treatment.
- **Solution:**
  1. **Missing compound styles — `apps/frontend/app/globals.css`**: Completes the secondary Chip treatment with each semantic color's soft background and foreground plus a matching inset border, without patching installed package files or changing Chip markup.
  2. **UI-system contract — `docs/architecture/ui/README.md`**: Records the local compatibility override and its ownership boundary.
- **Outcome:** A secondary Chip's `color` now controls its full semantic tint while `variant` continues to choose the solid, bordered, transparent, or soft presentation.

### HeroUI v3 Semantic Color Contract

- **Decision:** Use HeroUI v3's canonical color roles throughout frontend source and reserve custom tokens for product-specific concepts.
- **Problem:** The TailorCV theme mixed v3 variables with v2-era `primary`, `secondary`, `content1-4`, numbered semantic shades, and fixed component palettes, so valid Tailwind classes did not consistently inherit HeroUI's light/dark foreground and calculated-state behavior.
- **Solution:**
  1. **Canonical theme ownership — `apps/frontend/app/globals.css`**: Makes emerald the HeroUI `accent`, defines canonical surface, overlay, neutral, field, status, focus, border, and separator values, and leaves calculated variants plus the semantic Tailwind bridge to `@heroui/styles`.
  2. **Frontend consumer migration — `apps/frontend/app/`, `apps/frontend/e2e/`**: Replaces v2 aliases and numbered semantic shades with `accent`, surface, default, muted, border, separator, focus, overlay, and soft-status utilities according to their UI roles.
  3. **Durable contract — `CLAUDE.md`, `docs/architecture/ui/README.md`, and `docs/architecture/ui/adr/0002-use-heroui-v3-semantic-color-tokens.md`**: Records the canonical vocabulary and prevents compatibility aliases from returning.
- **Outcome:** TailorCV now has one HeroUI v3-aware color contract whose components inherit the correct light/dark values and semantic foreground pairings.

## 2026-08-04

### HeroUI 3.2.3 Upgrade

- **Decision:** Upgrade HeroUI from `3.0.0-beta.7` to exactly `3.2.3`, adopt its current compound-component contract, and retain TailorCV's intentional Tooltip behavior.
- **Problem:** The frontend remained on a beta release whose Checkbox composition, React Aria peer model, theme behavior, and supported Node runtime had changed across the stable HeroUI releases.
- **Solution:**
  1. **Exact dependency migration — `apps/frontend/package.json` and `package-lock.json`**: Pins `@heroui/react` and `@heroui/styles` to `3.2.3`, aligns the date dependency, and records the updated HeroUI/React Aria graph.
  2. **Checkbox composition migration — `apps/frontend/app/components/auth/register/register-terms-field.tsx`, onboarding item components, and resume-review cards**: Moves `Checkbox.Control` inside `Checkbox.Content`, removes invalid nested labels, and preserves existing controlled behavior.
  3. **Explicit stylesheet boundary — `apps/frontend/app/globals.css`**: Imports HeroUI through its public `@heroui/styles/css` export so Turbopack cannot combine 3.2 component markup with a persisted beta stylesheet, and keeps immediate Tooltip closing through `--tooltip-close-delay: 0ms`.
  4. **Focused interaction coverage — registration and onboarding component tests**: Covers accessible registration terms toggling and the current-item end-date clearing behavior affected by the migrated checkboxes.
- **Outcome:** TailorCV source now targets HeroUI 3.2.3's public composition and theme contracts, with runtime and browser verification still explicitly pending authorization.
