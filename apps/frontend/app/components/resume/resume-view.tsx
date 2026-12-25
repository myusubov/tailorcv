'use client';

import { useQuery } from '@tanstack/react-query';

import { ResumeGenerating } from '@/app/components/resume/generating/resume-generating';
import { ResumeReady } from '@/app/components/resume/ready/resume-ready';
import { ResumeFailed } from '@/app/components/resume/resume-failed';
import { resumeQueries } from '@/lib/queries/resumes.queries';
import type { GetResumeOutput } from '@/lib/types/resumes';

/** Shows the screen for the resume's status, starting from the server's copy and refetching. */
export function ResumeView({ resume }: { resume: GetResumeOutput }) {
  const { data } = useQuery({
    ...resumeQueries.detail(resume.id),
    initialData: resume,
  });

  switch (data.status) {
    case 'GENERATING':
      return <ResumeGenerating id={data.id} repositories={data.repositories} />;
    case 'READY':
      return <ResumeReady resume={data} />;
    case 'FAILED':
      return (
        <ResumeFailed
          id={data.id}
          failureReason={data.failureReason}
          repositories={data.repositories}
        />
      );
  }
}
