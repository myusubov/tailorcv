import Link from 'next/link';
import type { ReactNode } from 'react';

import { ROUTES } from '@/lib/config/constants';
import { archivo } from '@/lib/fonts/archivo';

import { SiteFooter } from '../landing/site-footer';
import { LegalWordmark } from './legal-wordmark';

const PAGE_LINKS = [
  { href: '/', label: 'Home' },
  { href: ROUTES.PRIVACY, label: 'Privacy' },
  { href: ROUTES.TERMS, label: 'Terms' },
] as const;

interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

interface LegalPageProps {
  title: string;
  path: typeof ROUTES.PRIVACY | typeof ROUTES.TERMS;
  lastUpdated: string;
  intro: ReactNode;
  sections: LegalSection[];
}

/** Renders a legal page: the wordmark, page links, a contents list and one text column. */
export function LegalPage({
  title,
  path,
  lastUpdated,
  intro,
  sections,
}: LegalPageProps) {
  return (
    // `light` keeps this page light under a dark system theme, like the landing page.
    <div
      className={`light landing-page ${archivo.variable} min-h-screen antialiased`}
    >
      <div className="bg-landing-mat">
        <header>
          <LegalWordmark />
          <nav aria-label="Pages" className="px-5 pt-5 sm:px-8 sm:pt-6">
            <ul className="flex flex-wrap gap-2">
              {PAGE_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={href === path ? 'page' : undefined}
                    className="border-landing-ink hover:bg-landing-tape aria-[current=page]:bg-landing-ink aria-[current=page]:text-landing-chalk inline-flex h-10 items-center rounded-full border px-4 font-medium transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-2xl px-5 pt-16 pb-24 text-lg leading-relaxed sm:px-0 sm:pt-20 sm:pb-32">
          <h1 className="text-5xl leading-tight font-medium tracking-tight">
            {title}
          </h1>
          <p className="text-landing-ink-muted mt-2 text-base">
            Last updated {lastUpdated}
          </p>

          <div className="mt-10 flex flex-col gap-5">{intro}</div>

          <nav
            aria-labelledby="contents"
            className="border-landing-rule bg-landing-paper mt-10 rounded-md border px-5 py-4 text-base"
          >
            <p id="contents" className="text-landing-ink-muted">
              On this page
            </p>
            <ul className="mt-1">
              {sections.map(({ id, title: sectionTitle }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="hover:text-landing-action inline-block rounded-sm py-1 underline-offset-4 hover:underline"
                  >
                    {sectionTitle}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {sections.map(({ id, title: sectionTitle, body }) => (
            <section
              key={id}
              id={id}
              aria-labelledby={`${id}-title`}
              className="scroll-mt-8 pt-14"
            >
              <h2
                id={`${id}-title`}
                className="text-2xl leading-snug font-semibold"
              >
                {sectionTitle}
              </h2>
              <div className="mt-3 flex flex-col gap-5">{body}</div>
            </section>
          ))}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
