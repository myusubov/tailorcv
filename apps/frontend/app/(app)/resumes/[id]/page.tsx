import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ResumeView } from '@/app/components/resume/resume-view';
import { PageLoadError } from '@/app/components/ui/page-load-error';
import { requireUser } from '@/lib/auth/guards';
import { getResume } from '@/lib/data/resumes';

export const metadata: Metadata = { title: 'Resume' };

export default async function ResumePage(props: PageProps<'/resumes/[id]'>) {
  await requireUser();

  const { id } = await props.params;
  const result = await getResume(id);

  if (!result.ok) {
    if (result.status === 404) notFound();
    // Not thrown: in production error.tsx gets no status or code from a server error.
    return (
      <PageLoadError
        image="/images/errors/cat-on-resume.svg"
        title="We couldn’t load your resume"
        description="Something went wrong on our side. Your resume is safe. Wait a moment, then try again."
      />
    );
  }

  return <ResumeView resume={result.data} />;
}
