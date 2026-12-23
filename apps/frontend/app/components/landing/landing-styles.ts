export const LANDING_CONTAINER = 'mx-auto w-full max-w-[77.5rem] px-5 sm:px-8';

export const LANDING_SECTION = 'border-t border-landing-rule py-24 lg:py-32';

export const LANDING_HEADING =
  'landing-display text-[clamp(2rem,4vw,3rem)] leading-[1.02] text-landing-ink';

export const LANDING_BODY =
  'text-[1.0625rem] leading-[1.6] text-landing-ink-muted';

// No display utility here: call sites add `inline-flex`, so `hidden sm:inline-flex` never competes with a base one.
export const LANDING_BUTTON =
  'items-center justify-center rounded-md bg-landing-action font-semibold text-white transition-colors hover:bg-landing-action-hover';

export const LANDING_TEXT_LINK =
  'font-semibold text-landing-action underline decoration-landing-action/30 underline-offset-4 transition-colors hover:decoration-landing-action';
