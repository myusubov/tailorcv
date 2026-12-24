import { notFound } from 'next/navigation';

import { ResumeLoadError } from '@/app/components/resume/resume-load-error';
import { ResumeView } from '@/app/components/resume/resume-view';
import { requireUser } from '@/lib/auth/guards';
import { getResume } from '@/lib/data/resumes';

export default async function ResumePage(props: PageProps<'/resumes/[id]'>) {
  await requireUser();

  const { id } = await props.params;
  const result = await getResume(id);

  if (!result.ok) {
    if (result.status === 404) notFound();
    // Not thrown: in production error.tsx gets no status or code from a server error.
    return <ResumeLoadError error={result.error} />;
  }

  return <ResumeView resume={result.data} />;
}
