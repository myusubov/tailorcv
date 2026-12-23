import Link from 'next/link';

import { ROUTES } from '@/lib/config/constants';

import { GithubIcon } from '../icons/brand-icons';
import { LANDING_LINKS } from './landing-content';
import { LandingLogo } from './landing-logo';
import { LANDING_CONTAINER } from './landing-styles';

const FOOTER_LINK =
  'rounded-sm text-landing-ink transition-colors hover:text-landing-action';

/** Renders the landing footer: account links, the source code link and the author credit. */
export function SiteFooter() {
  return (
    <footer className="border-t border-landing-rule">
      <div
        className={`${LANDING_CONTAINER} flex flex-col gap-10 py-12 md:flex-row md:items-start md:justify-between`}
      >
        <div className="max-w-[22rem]">
          <LandingLogo />
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-landing-ink-muted">
            Resumes written from your GitHub repositories, fitted to each job.
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[0.9375rem] font-semibold">
            <li>
              <Link href={ROUTES.LOGIN} className={FOOTER_LINK}>
                Sign in
              </Link>
            </li>
            <li>
              <Link href={ROUTES.REGISTER} className={FOOTER_LINK}>
                Create account
              </Link>
            </li>
            <li>
              <a
                href={LANDING_LINKS.source}
                className={`${FOOTER_LINK} inline-flex items-center gap-2`}
              >
                <GithubIcon className="size-4" />
                Source code
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-landing-rule">
        <div
          className={`${LANDING_CONTAINER} flex flex-col gap-2 py-6 text-sm text-landing-ink-muted sm:flex-row sm:justify-between`}
        >
          <p>
            A personal project by{' '}
            <a
              href={LANDING_LINKS.author}
              className="rounded-sm font-semibold text-landing-ink underline decoration-landing-ink/30 underline-offset-4 transition-colors hover:decoration-landing-ink"
            >
              Murad Yusubov
            </a>
            .
          </p>
          <p>© {new Date().getFullYear()} TailorCV</p>
        </div>
      </div>
    </footer>
  );
}
