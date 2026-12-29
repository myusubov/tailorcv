'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { resumeQueries } from '@/lib/queries/resumes.queries';
import type { ListResumesOutput } from '@/lib/types/resumes';

import { DeleteResumeDialog } from './delete-resume-dialog';
import { RenameResumeDialog } from './rename-resume-dialog';
import { ResumeCard } from './resume-card';
import { ResumeGrid } from './resume-grid';

type OpenDialog = { action: 'rename' | 'delete'; id: string };

/**
 * Lists the user's resumes, starting from the server's copy and refetching.
 * Holds the one rename or delete dialog that all the cards open.
 */
export function ResumeList({ resumes }: { resumes: ListResumesOutput }) {
  const { data } = useQuery({
    ...resumeQueries.list(),
    initialData: resumes,
  });
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const selectedResume = data.find((resume) => resume.id === dialog?.id);
  const closeDialog = () => setDialog(null);

  return (
    <>
      <ResumeGrid>
        {data.map((resume) => (
          <li key={resume.id} className="min-w-0">
            <ResumeCard
              resume={resume}
              onRename={() => setDialog({ action: 'rename', id: resume.id })}
              onDelete={() => setDialog({ action: 'delete', id: resume.id })}
            />
          </li>
        ))}
      </ResumeGrid>
      <RenameResumeDialog
        id={dialog?.action === 'rename' ? dialog.id : null}
        resume={selectedResume}
        onClose={closeDialog}
      />
      <DeleteResumeDialog
        id={dialog?.action === 'delete' ? dialog.id : null}
        resume={selectedResume}
        onClose={closeDialog}
      />
    </>
  );
}
