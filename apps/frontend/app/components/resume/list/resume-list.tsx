'use client';

import { useQuery } from '@tanstack/react-query';

import { resumeQueries } from '@/lib/queries/resumes.queries';
import type { ListResumesOutput } from '@/lib/types/resumes';

import { ResumeCard } from './resume-card';
import { ResumeGrid } from './resume-grid';

/** Lists the user's resumes, starting from the server's copy and refetching. */
export function ResumeList({ resumes }: { resumes: ListResumesOutput }) {
  const { data } = useQuery({
    ...resumeQueries.list(),
    initialData: resumes,
  });

  return (
    <ResumeGrid>
      {data.map((resume) => (
        <li key={resume.id} className="min-w-0">
          <ResumeCard resume={resume} />
        </li>
      ))}
    </ResumeGrid>
  );
}
