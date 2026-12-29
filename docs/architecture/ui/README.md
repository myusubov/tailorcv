# UI: HeroUI and Tailwind Component System

> TailorCV's frontend UI composes HeroUI v3 primitives with Tailwind CSS 4 and repository-owned theme tokens.

---

## 1. Core Philosophy

| Pillar                       | Description                                                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Accessible primitives**    | HeroUI and React Aria own component semantics, keyboard behavior, and compound-component contracts.                                                                 |
| **Canonical semantic theme** | TailorCV sets its own OKLCH values in `globals.css` (plum accent, warm neutrals) while retaining HeroUI's semantic names, calculated states, and Tailwind mappings. |
| **Deliberate upgrades**      | HeroUI versions are pinned exactly and upgraded only after release-note, type, interaction, and visual review.                                                      |

### 1.1 Durable Decisions

- [0001-pin-heroui-exact-versions.md](adr/0001-pin-heroui-exact-versions.md) - Pin HeroUI packages exactly and treat every upgrade as an explicit migration.
- [0002-use-heroui-v3-semantic-color-tokens.md](adr/0002-use-heroui-v3-semantic-color-tokens.md) - Keep application color usage on HeroUI v3 semantic roles rather than compatibility aliases or numbered palettes.

---

## 2. Architecture Overview

```text
@heroui/react components
        +
@heroui/styles theme contract
        +
apps/frontend/app/globals.css TailorCV tokens
        -> feature-local React views
```

---

## 3. Key Files & Entry Points

| File                                                                                                              | Purpose                                                                                                                                                                                                                                            | When to Read                                                                                    |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `apps/frontend/package.json`                                                                                      | Pins the supported HeroUI and Tailwind versions.                                                                                                                                                                                                   | Any component-library upgrade.                                                                  |
| `apps/frontend/app/globals.css`                                                                                   | Imports HeroUI's explicit CSS export and owns TailorCV theme tokens and intentional global overrides.                                                                                                                                              | Theme or cross-component styling changes.                                                       |
| `apps/frontend/app/layout.tsx`                                                                                    | Mounts global UI providers, including HeroUI Toast and the offline banner, and loads Inter and the headline font Archivo.                                                                                                                          | Provider, global feedback or app-wide font changes.                                             |
| `apps/frontend/app/components/ui/offline-banner.tsx`                                                              | Fixed top banner (`role="status"`) shown while React Query's `onlineManager` reports offline, so it agrees with paused queries.                                                                                                                    | Offline feedback changes.                                                                       |
| `apps/frontend/app/components/ui/error-state.tsx`                                                                 | The one error card, with an optional picture, details, link action and retry. It covers the window by default; `placement="page"` keeps the navigation visible. `page-load-error.tsx` beside it is the version for a page whose data did not load. | Page-level error UI changes.                                                                    |
| `apps/frontend/public/images/errors/`                                                                             | The pictures for `ErrorState`, one SVG per error.                                                                                                                                                                                                  | A new or changed error picture.                                                                 |
| `apps/frontend/app/components/ui/drawing-logo.tsx`, `logo-loader.tsx`, `brand-lockup.tsx`                         | The logo mark drawing itself, the full-window loader that uses it, and the mark beside the name. `DrawingLogo` repeats the shape of `public/brand/tailorcv-mark-primary.svg`.                                                                      | Logo or page loading changes.                                                                   |
| `apps/frontend/lib/utils/error-toast.tsx`                                                                         | `showErrorToast` and the `FRIENDLY_ERROR_MESSAGES` map shared by error toasts and `ErrorState`.                                                                                                                                                    | Error copy or toast behavior changes.                                                           |
| `apps/frontend/app/page.tsx`, `apps/frontend/app/components/landing/`                                             | Signed-out landing page. Copy, sample data and the screenshot manifest live in `landing-content.ts`; GSAP plugins are registered in `landing/gsap.ts`.                                                                                             | Landing copy, sections, screenshots or motion changes.                                          |
| `apps/frontend/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `opengraph-image.jpg`, `favicon.ico`, `apple-icon.png` | Search and share metadata: the title template, the production address (`SITE_URL`), the share image and the icons.                                                                                                                                 | A new public page, or a change to titles, link previews or icons.                               |
| `apps/frontend/app/components/landing/three/`                                                                     | Three.js scenes for the landing page: `loom-scene.ts` (hero threads and cloth), `cloth.ts` (cloth physics), `loom-shaders.ts`, `resume-print.ts`, `logo-scene.ts` (closing logo) and `stage.ts` (shared render loop).                              | Any change to the landing page's 3D parts.                                                      |
| `apps/frontend/app/privacy/page.tsx`, `apps/frontend/app/terms/page.tsx`, `apps/frontend/app/components/legal/`   | Public Privacy Policy and Terms of Use. The text lives in the two pages; `LegalPage` owns the shared layout.                                                                                                                                       | Legal text or layout changes, and any change to what the app stores or sends to other services. |
| `apps/frontend/app/components/auth/auth-artwork.tsx`                                                              | The decorative artwork shared by the auth card, the GitHub connect screen and the repository picker.                                                                                                                                               | Card artwork changes.                                                                           |
| `apps/frontend/app/components/app-nav/`                                                                           | The main navigation of the `(app)` pages: `app-nav.tsx` finds the current page, `phone-bar.tsx` and `sidebar.tsx` draw it, and `nav-items.ts` lists the links.                                                                                     | Navigation changes, or a new main page.                                                         |
| `apps/frontend/app/components/app-nav/account/`                                                                   | The account menu: theme choice, **Manage account** (Clerk's window) and **Sign out**. `clerk-profile-appearance.ts` gives the window the app's colors.                                                                                             | Account menu or Clerk window changes.                                                           |
| `apps/frontend/app/components/projects/list/`                                                                     | The Projects page: a card per analyzed repository with its technologies, an **Add project** tile and the skeleton.                                                                                                                                 | Projects page changes.                                                                          |
| `eslint.config.mjs`                                                                                               | Turns on `better-tailwindcss/enforce-canonical-classes` for the frontend.                                                                                                                                                                          | Tailwind lint changes.                                                                          |

---

## 4. Component Flow

```mermaid
flowchart LR
  H[HeroUI primitive] --> C[Feature component composition]
  S[HeroUI styles] --> T[TailorCV theme tokens]
  T --> C
  C --> U[Accessible user interaction]
```

---

## 5. Component / Module Structure

```text
apps/frontend/
├── package.json             # Exact HeroUI version contract
└── app/
    ├── globals.css          # HeroUI import and TailorCV theme
    ├── layout.tsx           # Global providers
    └── components/          # Feature-local HeroUI compositions
```

---

## 6. Patterns & Conventions

- Import public components and utilities from `@heroui/react`; do not depend on private HeroUI source paths.
- Import `@heroui/styles/css` immediately after Tailwind in `globals.css`; the explicit public CSS export prevents Turbopack's persisted module graph from retaining beta-era styles after a package upgrade.
- Follow the compound-component structure documented for the installed version. In HeroUI 3.2.3, `Checkbox.Control` belongs inside `Checkbox.Content`.
- Preserve accessible names through visible content and semantic HeroUI composition rather than test-only selectors.
- Keep TailorCV palette ownership in `globals.css`; add global interaction overrides only when the application intentionally differs from HeroUI defaults.
- Complete incomplete HeroUI component treatments in the global component layer rather than patching package files. The local secondary Chip treatment combines each semantic color's soft background and foreground with a matching inset border.
- Override HeroUI's canonical base variables instead of recreating its Tailwind bridge or calculated hover/soft colors. Use `accent`, `surface`, `default`, `muted`, `separator`, `border`, `focus`, and state tokens according to semantic intent.
- Keep the light and dark OKLCH values, selectors, radii, and Inter assignment synchronized as one theme contract; TailorCV-specific decorative tokens remain outside those blocks. The dark accent is a lighter plum than the light one, which is unreadable as text on dark surfaces.
- Keep genuinely product-specific decorative colors explicitly namespaced, such as landing and orb tokens. The auth card uses HeroUI's semantic tokens, except its logo tile, which uses `landing-action` so the white mark shows in both themes.
- The landing and legal pages are light only: their wrapper carries `light landing-page`, which re-declares HeroUI's light tokens under a dark system theme. They use the light-only `--landing-*` palette (pale cutting mat, plum actions, pink tape, orange stitch); the hero's thread colours live in `THREAD_BANDS`, not in CSS. Put `landing-on-dark` on dark areas so focus rings turn light pink. The older `--landing-bg`/`--landing-text` tokens remain only for `app/not-found.tsx`.
- `.landing-page` sets its background in unlayered CSS, which beats a background utility on the same element. Put a different background on an inner element, as `LegalPage` does.
- The Privacy Policy describes what the app really stores and which services receive it. Update it in the same change that alters either. Both legal pages use `CONTACT_EMAIL` from `lib/config/constants.ts`, and the landing footer links to them.
- Declare a font that most pages use in the root layout, like Inter and Archivo. Keep a font for one route in its own module, like `landing/landing-fonts.ts`, because Next preloads every font a route's modules declare, used or not.
- Prefer built-in Tailwind classes to arbitrary values (`h-104`, not `h-[26rem]`). ESLint warns about these and fixes them with `--fix`. The rule skips `rounded-*`, because the theme rescales radii and the suggested class changes the look.
- Landing motion uses GSAP inside `gsap.matchMedia()`, so reduced motion shows the final state. Elements marked `data-reveal` start hidden only when scripting is on and motion is allowed, with a 4-second CSS failsafe that shows them if the script never runs.
- Outside the landing page, import `gsap` directly and register only the plugins that component needs. `landing/gsap.ts` registers the landing page's scroll and drag plugins.
- Landing 3D uses plain Three.js, not React Three Fiber. Components load a scene with a dynamic `import()`, so Three.js stays out of the initial bundle. A scene factory returns `null` without WebGL 2 and the component shows a flat version; canvases are `aria-hidden`, and the hero's resume text is also in the markup. `createStage` runs a scene only while its canvas is on screen and draws single frames for reduced motion.
- The hero's `THREAD_BANDS` heights in `landing-content.ts` must match the line positions in `three/resume-print.ts`: each thread colour meets the cloth at the lines its file supports. Change them together.
- Use HeroUI's `secondary` field variants when OTP slots or password inputs sit directly on a `surface` Card so their `default` background remains distinguishable in light and dark themes without changing global field tokens. The auth card instead gives its fields a visible border through the `.auth-card` tokens.
- Use `ErrorState` for every page-level error and pass what differs. Use `placement="page"` on pages with navigation. Draw its picture as a 376×220 SVG in the brand colors, with the animation inside the file under `prefers-reduced-motion: no-preference`.
- `AppNav` is a glass bar at the bottom below 1024px and a solid sidebar from 1024px. Both are fixed to the window, so `(app)/layout.tsx` reserves their space. Add a page by adding it to `nav-items.ts` with its own icon.
- Navigation icons are plain line icons that move on hover and when their page is current. Keep the illustrated characters for errors and rare moments.
- The phone bar's bent glass edge works only in Chromium. Other browsers show plain frosted glass, so nothing may depend on it.
- Build a list page's skeleton from HeroUI `Skeleton` inside the same grid component as the real cards, so nothing moves when the data arrives. Examples: `ResumeGrid`, `ProjectGrid`.
- In HeroUI 3.2.3, chips with different `variant`s on one page take the last rendered chip's variant when they re-render. Give them the same variant and set the difference through `className`, as `project-technologies.tsx` does.
- The theme choice exists only in the account menu, so signed-out pages follow the system theme or the last choice.
- Give each page a short `title`; the root layout adds `| TailorCV`. A client page takes it from a `layout.tsx` beside it.
- A new public page also needs `alternates.canonical` and an entry in `sitemap.ts`. A new signed-in page belongs in the `disallow` list in `robots.ts`.
- A page's `openGraph` object replaces the layout's whole object, so set every field it needs on the page.
- Put one component in each file, as described in [code patterns](../code-patterns.md#naming-conventions).
- Keep HeroUI Toast and Sonner as separate existing feedback systems until a dedicated consolidation decision is made.

---

## 7. Integration Points

| Domain                  | Relationship                                                                | Key Interface                                                  |
| ----------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Dependency management   | Owns workspace placement, exact package resolution, and peer-tree review.   | `apps/frontend/package.json`, `package-lock.json`              |
| Development environment | Supplies the Node 24 runtime used by the supported HeroUI toolchain.        | `.nvmrc`, CI, Docker, root `engines`                           |
| Auth flows              | Uses Checkbox, InputOTP, Form, and Toast for custom authentication screens. | `apps/frontend/app/components/auth/`                           |
| Onboarding              | Uses Button, Checkbox, SearchField and ScrollShadow.                        | `apps/frontend/app/components/onboarding/`                     |
| Clerk account window    | The account menu opens it and passes it the theme's CSS variables.          | [auth ADR 0001](../auth/adr/0001-use-clerks-account-window.md) |

---

## 8. Implementation Status

- [x] HeroUI React and Styles pinned to `3.2.3`
- [x] Tailwind CSS 4 retained as the styling engine
- [x] HeroUI 3.2 Checkbox composition adopted across current application usages
- [x] HeroUI v3 semantic color contract adopted across frontend consumers
- [x] Secondary Chip color and bordered-treatment combinations completed locally
- [x] Immediate Tooltip closing preserved through `--tooltip-close-delay`
- [x] One native CSS entrance for the shared auth card, turned off for reduced motion
- [x] Offline banner mounted in the root layout and a full-height `ErrorState` (2026-10-23; unverified, see the changelog)
- [x] Landing page redesigned as a cutting table with Three.js scenes (2026-12-23; frame rate not measured on a real GPU, checks recorded in the changelog)
- [x] Plum theme and logo across the app, and public Privacy and Terms pages (2026-12-25; checks recorded in the changelog)
- [x] `ErrorState` redesigned as the shared error page, with pictures for the three resume errors (2026-12-25; the onboarding and app-wide errors have no picture and were not viewed)
- [x] Main navigation with an account menu: glass phone bar and desktop sidebar (2026-12-27; not viewed in the app)
- [x] Navigation on `/resumes/[id]` (2026-12-27)
- [x] Resumes and Projects pages with cards and skeletons (2026-12-27; rendered with sample data in light and dark mode and at phone width)
- [x] Search and share metadata, share image, new icons and page titles (2026-12-27; tags checked on the dev site, tab titles not viewed)
- [ ] "New tailored resume" has its own flow: it opens `/onboarding` for now
- [ ] **Add project**, **Re-analyze** and a resume card's **Download PDF**: shown but do nothing yet
- [ ] Landing screenshots: every slot in `LANDING_ASSETS` still renders a placeholder
- [ ] Complete authorized type, test, build, dependency-tree, and browser verification

---

## 9. Risks & Mitigations

| Risk                                                            | Mitigation                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| A HeroUI release changes a compound API outside a major version | Keep exact pins and inspect every intervening release before upgrading.              |
| React Aria peer packages resolve incompatibly                   | Regenerate the lockfile and inspect the installed peer tree for every upgrade.       |
| Shared theme changes regress contrast or overlays               | Review representative light/dark screens and keyboard focus behavior.                |
| Mocks hide an invalid real component composition                | Keep behavior-focused tests and include real-browser checks for upgraded primitives. |

---

## 10. History & Decisions

- **Changelog:** [changelog.md](changelog.md)
- **Architecture decisions:** [adr/](adr/)
