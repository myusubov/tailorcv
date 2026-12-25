# Onboarding Changelog Archive (2026 H2)

> Archived implementation history for Onboarding, July-December 2026. Entries remain newest-first. Newer history is in [changelog.md](changelog.md).

---

## 2026-08-04

### HeroUI 3.2 Current-Item Checkboxes

- **Problem:** Education, experience, and project item forms still used HeroUI's beta-era Checkbox sibling composition, which no longer matches the 3.2.3 compound-component contract.
- **Solution:**
  1. **Current Checkbox structure — `education-item-content.tsx`, `experience-item-content.tsx`, and `project-item-content.tsx`**: Moves each `Checkbox.Control` inside `Checkbox.Content` while preserving controlled values and end-date clearing.
  2. **Behavior-focused mocks and coverage — `experience-item-content.test.tsx` and `project-item-content.test.tsx`**: Makes the Checkbox mock expose a real accessible checkbox and proves selecting the current-item option clears the saved end date.
- **Outcome:** Manual-entry current-item controls target HeroUI 3.2.3 while retaining their form-state behavior and accessible visible labels.

## 2026-08-03

### Global Loading Test Alignment

- **Problem:** The `GlobalLoading` regression test mocked HeroUI without the hydration hook used by the component and still expected the previous arbitrary z-index class, causing the frontend suite to fail before exercising the portal behavior.
- **Solution:**
  1. **Hydration boundary mock — `apps/frontend/app/components/ui/global-loading.test.tsx`**: Added a deterministic `useIsHydrated()` mock so the test renders the client-only portal state.
  2. **Current class contract — `apps/frontend/app/components/ui/global-loading.test.tsx`**: Updated the assertion to the component's native `z-100` utility while preserving its accessibility, portal, and scroll-lock checks.
- **Outcome:** The focused test exercises the implemented hydrated loading overlay contract instead of failing on stale test infrastructure.

## 2026-07-17

### Minimal Global Loading Overlay

- **Decision:** Use one reusable body-level loading portal for blocking page prerequisites while preserving progressive skeletons for structured repository data.
- **Problem:** The initial GitHub connection check used a feature-specific skeleton constrained by the onboarding layout, so it could not reliably cover the viewport or be reused by other application flows.
- **Solution:**
  1. **Reusable portal:** Added `apps/frontend/app/components/ui/global-loading.tsx` with customizable status copy, hydration-safe `document.body` portal placement, accessible status semantics, and body-scroll restoration.
  2. **GitHub connection state:** Updated `apps/frontend/app/components/onboarding/github/github-step.tsx` to render `GlobalLoading` only while `isLoadingConnection` is true, and removed the obsolete `github-loading-view.tsx` without changing progressive repository-grid loading.
  3. **Focused regression coverage:** Added `apps/frontend/app/components/ui/global-loading.test.tsx` to verify portal ownership, custom copy, status attributes, and scroll cleanup.
- **Outcome:** Blocking application work can present a minimal full-viewport loading state that escapes local layout boundaries, while GitHub repository results continue loading progressively in place.

## 2026-07-03

### GitHub Repo Results Internal Scroll

- **Decision:** Make the GitHub repo picker use a bounded flex shell where only the repository results region scrolls.
- **Problem:** Large GitHub repository lists pushed the Analyze/Back actions below the fold, and applying scroll behavior directly to the results component did not work because its parent chain did not provide a bounded flex height.
- **Solution:**
  1. **Bounded shell:** Updated `apps/frontend/app/components/onboarding/github/github-repo-selection-view.tsx` to give the GitHub picker a `100dvh`-based height with its own vertical padding.
  2. **Flex parent chain:** Made the animated picker wrapper a `flex` column with `min-h-0`, `flex-1`, and `overflow-hidden` so child regions can shrink correctly.
  3. **Scrollable results:** Updated `apps/frontend/app/components/onboarding/github/github-repo-selection-results.tsx` to use `flex-1`, `min-h-0`, and `overflow-y-auto` for the repo list area.
  4. **Persistent footer:** Updated `apps/frontend/app/components/onboarding/github/github-repo-selection-actions.tsx` so the action row does not shrink into the scrollable list.
- **Outcome:** Long GitHub repo lists now scroll inside the results region while the header/search controls and action row remain available in the picker layout.

## 2026-07-03

### GitHub Animated Shell Horizontal Padding

- **Decision:** Move onboarding layout padding from the route `main` element onto the keyed animated content shell, with GitHub mode using no horizontal route padding.
- **Problem:** The shared onboarding page wrapper applied `px-4 sm:px-6` to every method, which made the GitHub repo picker unsuitable for an internal scroll layout because the eventual repo-list scrollbar would be inset by the global page padding. Switching the wrapper class directly from selected method state also caused the outgoing method-selection view to lose padding during its exit animation.
- **Solution:**
  1. **Neutral route landmark:** Updated `apps/frontend/app/onboarding/page.tsx` so `main` no longer owns the centered padded shell.
  2. **Animated layout shell:** Applied the mode-specific shell class to the keyed `motion.div`, allowing the exiting screen to retain its own layout while the entering GitHub screen receives `mx-auto max-w-6xl`.
  3. **Normal-flow preservation:** Retained `mx-auto max-w-6xl px-4 py-8 sm:px-6` for method selection, upload, and manual entry views.
- **Outcome:** The GitHub path can own horizontal spacing inside its feature layout without inheriting global page padding, while animated transitions no longer remove padding from the outgoing onboarding screen.
