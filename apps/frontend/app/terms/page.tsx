import type { Metadata } from 'next';

import { CONTACT_EMAIL, ROUTES } from '@/lib/config/constants';

import { LegalLink } from '../components/legal/legal-link';
import { LegalList } from '../components/legal/legal-list';
import { LegalPage } from '../components/legal/legal-page';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'The short, plain rules for using TailorCV.',
  alternates: { canonical: ROUTES.TERMS },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      path={ROUTES.TERMS}
      lastUpdated="25 December 2026"
      intro={
        <>
          <p>
            TailorCV is a free personal project by Murad Yusubov, who is the “I”
            on this page. These are the rules for using it, kept short so you
            might actually read them.
          </p>
          <p>By creating an account, you agree to them.</p>
        </>
      }
      sections={[
        {
          id: 'account',
          title: 'Your account',
          body: (
            <p>
              You need to be at least 18, because the AI service that writes the
              resumes requires it. Use your own email address and keep your
              sign-in details to yourself.
            </p>
          ),
        },
        {
          id: 'your-content',
          title: 'Your code and your resumes',
          body: (
            <>
              <p>
                Your code, your details and your resumes stay yours. You allow
                TailorCV to read and store them, and to pass them to the
                services listed in the{' '}
                <LegalLink href={ROUTES.PRIVACY}>Privacy Policy</LegalLink>,
                only so the app can do its job.
              </p>
              <p>
                Pick only repositories you’re allowed to share. Code that
                belongs to your employer usually isn’t yours to send to an AI
                service.
              </p>
            </>
          ),
        },
        {
          id: 'check-your-resume',
          title: 'Check your resume before you send it',
          body: (
            <p>
              The AI is told to stick to what your code shows, but it can still
              get things wrong. What you send to an employer is your
              responsibility, so read it first. I can’t promise an interview, a
              job or a pass through an applicant tracking system. If you do get
              the job, the credit is all yours.
            </p>
          ),
        },
        {
          id: 'fair-use',
          title: 'Fair use',
          body: (
            <>
              <p>Please don’t:</p>
              <LegalList>
                <li>break in, or try to reach other people’s data</li>
                <li>overload the service or use bots on it</li>
                <li>create a resume that pretends to be someone else’s work</li>
                <li>use TailorCV for anything illegal</li>
              </LegalList>
              <p>I may close accounts that do.</p>
            </>
          ),
        },
        {
          id: 'no-guarantees',
          title: 'No guarantees',
          body: (
            <>
              <p>
                TailorCV comes as it is. It can break, change, lose data or shut
                down, so keep your own copy of any resume you care about.
              </p>
              <p>
                As far as the law allows, I’m not responsible for losses that
                come from using it. Nothing here takes away rights the law gives
                you.
              </p>
            </>
          ),
        },
        {
          id: 'leaving',
          title: 'Leaving, changes and contact',
          body: (
            <>
              <p>
                You can stop using TailorCV at any time and ask me to delete
                your account.
              </p>
              <p>
                If these terms change, the date at the top changes too. For
                questions, email me at{' '}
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
