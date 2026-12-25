export const LANDING_CONTAINER = 'mx-auto w-full max-w-[80rem] px-5 sm:px-8';

export const LANDING_SECTION = 'py-20 lg:py-28';

export const LANDING_HEADING =
  'landing-display text-[clamp(2.5rem,5.6vw,4.75rem)] leading-[0.94] text-balance';

export const LANDING_BODY =
  'text-[1.125rem] leading-[1.55] text-landing-ink-muted';

// No display utility here: call sites add `inline-flex`, so `hidden sm:inline-flex` never competes with a base one.
const LANDING_BUTTON_BASE =
  'items-center justify-center rounded-full font-semibold transition-colors';

/** For light backgrounds. */
export const LANDING_BUTTON_PLUM = `${LANDING_BUTTON_BASE} bg-landing-action text-white hover:bg-landing-action-hover`;

/** For the plum closing section. */
export const LANDING_BUTTON_PAPER = `${LANDING_BUTTON_BASE} bg-landing-paper text-landing-ink hover:bg-landing-tape`;

export const LANDING_TEXT_LINK =
  'rounded-sm font-semibold underline decoration-current/35 decoration-2 underline-offset-[5px] transition-colors hover:decoration-current';
