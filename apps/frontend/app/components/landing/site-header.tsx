import Link from 'next/link';

import { ROUTES } from '@/lib/config/constants';

import { LandingLogo } from './landing-logo';
import { LANDING_BUTTON, LANDING_CONTAINER } from './landing-styles';

const SECTION_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#tailoring', label: 'Tailoring' },
  { href: '#questions', label: 'Questions' },
];

/** Renders the sticky landing header with section links and the sign-in and sign-up actions. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-landing-rule/80 bg-landing-paper/90 backdrop-blur-md">
      <div className={`${LANDING_CONTAINER} flex h-16 items-center gap-10`}>
        <LandingLogo />

        <nav aria-label="Page sections" className="hidden md:block">
          <ul className="flex items-center gap-7">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-sm text-[0.9375rem] font-medium text-landing-ink-muted transition-colors hover:text-landing-ink"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-5">
          <Link
            href={ROUTES.LOGIN}
            className="rounded-sm text-[0.9375rem] font-semibold text-landing-ink transition-colors hover:text-landing-action"
          >
            Sign in
          </Link>
          {/* Small screens rely on the hero button right below, so the header keeps only Sign in. */}
          <Link
            href={ROUTES.REGISTER}
            className={`${LANDING_BUTTON} hidden h-10 px-4 text-[0.9375rem] sm:inline-flex`}
          >
            Create your resume
          </Link>
        </div>
      </div>
    </header>
  );
}
