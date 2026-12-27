import type { Metadata } from 'next';

import { CONTACT_EMAIL, ROUTES } from '@/lib/config/constants';

import { LANDING_LINKS } from '../components/landing/landing-content';
import { LegalLink } from '../components/legal/legal-link';
import { LegalList } from '../components/legal/legal-list';
import { LegalPage } from '../components/legal/legal-page';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'What TailorCV stores about you, what the AI sees, and how to have it deleted.',
  alternates: { canonical: ROUTES.PRIVACY },
};

// Google reviews this page against the app, so change it whenever stored data or outside services change.
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      path={ROUTES.PRIVACY}
      lastUpdated="27 December 2026"
      intro={
        <>
          <p>
            TailorCV is a personal project run by one person, Murad Yusubov.
            When this page says “I”, that’s me. There’s no legal department
            behind it, so it’s written in normal words.
          </p>
          <p>
            In short: your data is used to sign you in and write your resume. I
            don’t sell it, show you ads or track you around the web.
          </p>
        </>
      }
      sections={[
        {
          id: 'what-is-stored',
          title: 'What TailorCV stores',
          body: (
            <>
              <LegalList>
                <li>your email address</li>
                <li>
                  the details you type in: contact details, work experience,
                  education, certifications and languages
                </li>
                <li>
                  your GitHub connection, including a temporary access token
                  from GitHub
                </li>
                <li>
                  for each repository you pick, its name, what the analyzer
                  found and the text of the key files it read
                </li>
                <li>
                  your resumes, and the job description if you add one to a
                  resume
                </li>
              </LegalList>
              <p>
                Your password isn’t on that list. Clerk, the sign-in service,
                looks after it, and TailorCV never stores it.
              </p>
              <p>
                The server also writes technical logs to help me fix problems.
                They can include your IP address and browser version.
              </p>
            </>
          ),
        },
        {
          id: 'google-and-apple',
          title: 'If you sign in with Google or Apple',
          body: (
            <p>
              Clerk receives the basic profile they share, such as your name,
              email address and profile picture. TailorCV saves only the email
              address. It’s used to sign you in and recognize your account, and
              never for ads or the AI.
            </p>
          ),
        },
        {
          id: 'github',
          title: 'What it reads on GitHub',
          body: (
            <>
              <p>
                TailorCV can only see the repositories you give its GitHub App
                access to. For the ones you pick, it reads the list of files and
                a few key files, such as the README, the database schema and
                some source code. It never changes anything.
              </p>
              <p>
                Private repositories you pick are treated the same way: their
                key files are stored and sent to the AI. Leave out anything
                confidential.
              </p>
              <p>
                You can change or remove its access at any time in your{' '}
                <LegalLink href="https://github.com/settings/installations">
                  GitHub settings
                </LegalLink>
                .
              </p>
            </>
          ),
        },
        {
          id: 'ai',
          title: 'What the AI sees',
          body: (
            <>
              <p>
                Google Gemini writes the headline, summary, skills and projects.
                To do that, it receives:
              </p>
              <LegalList>
                <li>
                  the names and descriptions of your repositories, which include
                  your GitHub username
                </li>
                <li>what the analyzer found in them</li>
                <li>up to about 4,000 characters of each key file</li>
                <li>the job description, if you add one</li>
              </LegalList>
              <p>
                TailorCV doesn’t send it your email address, contact details,
                work history or GitHub access. If any of those are written
                inside a key file, though, the AI will see them there.
              </p>
              <p>
                TailorCV uses Gemini’s free tier. Google may use what is sent
                there to improve its products, and its reviewers may read it.
                The details are in the{' '}
                <LegalLink href="https://ai.google.dev/gemini-api/terms">
                  Gemini API terms
                </LegalLink>
                .
              </p>
            </>
          ),
        },
        {
          id: 'services',
          title: 'Who else handles your data',
          body: (
            <>
              <p>TailorCV runs on a few outside services:</p>
              <LegalList>
                <li>Clerk, for accounts and sign-in</li>
                <li>GitHub, for reading your repositories</li>
                <li>Google Gemini, for writing the resume text</li>
                <li>Neon, for the database</li>
                <li>Fly.io, for the server, which is in the United States</li>
                <li>Vercel, for this website</li>
              </LegalList>
              <p>
                They get only what they need for that job. Nobody else gets your
                data unless the law requires it.
              </p>
            </>
          ),
        },
        {
          id: 'cookies',
          title: 'Cookies',
          body: (
            <p>
              Clerk uses cookies to keep you signed in and your account secure.
              Your browser may also remember whether you prefer light or dark
              mode. There are no advertising or analytics cookies.
            </p>
          ),
        },
        {
          id: 'deleting',
          title: 'Keeping and deleting your data',
          body: (
            <>
              <p>
                Your data stays for as long as you have an account. When the
                account is deleted, your details, GitHub connection, repository
                analyses and resumes are deleted from the database with it.
                Copies in logs and backups can last a little longer.
              </p>
              <p>
                To delete your account, open the account menu in the app, choose
                Manage account, then Security. If you don’t see the option
                there,{' '}
                <LegalLink href={`mailto:${CONTACT_EMAIL}`}>email me</LegalLink>{' '}
                and I’ll do it. You can also ask for a copy of your data, or for
                a mistake in it to be fixed.
              </p>
            </>
          ),
        },
        {
          id: 'contact',
          title: 'Changes and contact',
          body: (
            <>
              <p>
                If this page changes, the date at the top changes too. Earlier
                versions are in the{' '}
                <LegalLink href={LANDING_LINKS.source}>source code</LegalLink>.
              </p>
              <p>
                For questions or requests, email me at{' '}
                <LegalLink href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </LegalLink>
                .
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
