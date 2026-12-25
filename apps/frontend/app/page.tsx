import type { Metadata } from 'next';

import { archivo } from '@/lib/fonts/archivo';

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
  'TailorCV reads up to three of your GitHub repositories, writes a resume from what is in them, and fits a new copy to each job you apply for. Free.';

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
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    url: 'https://tailorcv.xyz',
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
      className={`light landing-page ${archivo.variable} ${jetbrainsMono.variable} min-h-screen antialiased`}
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
