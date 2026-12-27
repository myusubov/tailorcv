import type { Metadata } from 'next';

import { ResumeList } from '@/app/components/resume/list/resume-list';
import { PageLoadError } from '@/app/components/ui/page-load-error';
import { requireOnboardedUser } from '@/lib/auth/guards';
import { listResumes } from '@/lib/data/resumes';

export const metadata: Metadata = { title: 'Resumes' };

export default async function ResumesPage() {
  await requireOnboardedUser();

  const result = await listResumes();
  if (!result.ok) {
    return (
      <PageLoadError
        image="/images/errors/cat-in-drawer.svg"
        title="We couldn’t load your resumes"
        description="Something went wrong on our side. Your resumes are safe. Wait a moment, then try again."
      />
    );
  }

  return <ResumeList resumes={result.data} />;
}
