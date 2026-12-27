import type { Metadata } from 'next';

import {
  FinalCta,
  Hero,
  QuestionsSection,
  RailSection,
  RulesSection,
  SiteFooter,
  SiteHeader,
  StepsSection,
  TailoringSection,
  TapeSection,
} from './components/landing';
import { jetbrainsMono } from './components/landing/landing-fonts';

const TITLE = 'TailorCV: resumes written from your GitHub repositories';
const DESCRIPTION =
  'TailorCV writes your resume from your GitHub repositories and fits a new copy to each job you apply for. Free.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'developer resume',
    'GitHub resume',
    'resume from GitHub',
    'tailored resume',
    'job description resume',
    'ATS friendly resume',
  ],
  alternates: { canonical: '/' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    url: '/',
    siteName: 'TailorCV',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function LandingPage() {
  return (
    // `light` re-declares HeroUI's light tokens so this light-only page ignores a dark system theme.
    <div
      className={`light landing-page ${jetbrainsMono.variable} min-h-screen antialiased`}
    >
      <a
        href="#content"
        className="focus:bg-landing-sheet focus:text-landing-ink sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="content">
        <Hero />
        <TapeSection />
        <StepsSection />
        <TailoringSection />
        <RulesSection />
        <RailSection />
        <QuestionsSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
