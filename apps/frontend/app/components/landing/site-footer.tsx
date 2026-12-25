import Link from 'next/link';

import { ROUTES } from '@/lib/config/constants';

import { GithubIcon } from '../icons/github-icon';
import { LANDING_LINKS } from './landing-content';
import { LandingLogo } from './landing-logo';
import { LANDING_CONTAINER } from './landing-styles';

const FOOTER_LINK = 'rounded-sm transition-colors hover:text-landing-tape';

/** Renders the footer shared by the landing and legal pages. */
export function SiteFooter() {
  return (
    <footer className="landing-on-dark bg-landing-mat-deep text-landing-chalk">
      <div
        className={`${LANDING_CONTAINER} flex flex-col gap-10 py-12 md:flex-row md:items-start md:justify-between`}
      >
        <div className="max-w-88">
          <LandingLogo isOnDark />
          <p className="text-landing-chalk-muted mt-4 text-[0.9375rem] leading-relaxed">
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
              <Link href={ROUTES.PRIVACY} className={FOOTER_LINK}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href={ROUTES.TERMS} className={FOOTER_LINK}>
                Terms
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

      <div className="border-t border-white/12">
        <div
          className={`${LANDING_CONTAINER} text-landing-chalk-muted flex flex-col gap-2 py-6 text-sm sm:flex-row sm:justify-between`}
        >
          <p>
            A personal project by{' '}
            <a
              href={LANDING_LINKS.author}
              className="text-landing-chalk rounded-sm font-semibold underline decoration-current/35 underline-offset-4 transition-colors hover:decoration-current"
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
