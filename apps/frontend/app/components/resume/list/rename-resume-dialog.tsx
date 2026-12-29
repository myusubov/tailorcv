import { Modal } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import type { UpdateResumeRequestBody } from 'shared';

import { resumeMutations } from '@/lib/queries/resumes.queries';
import type { ResumeListItem } from '@/lib/types/resumes';

import { RenameResumeForm } from './rename-resume-form';
import { ResumeSummary } from './resume-summary';

type RenameResumeDialogProps = {
  id: string | null;
  resume: ResumeListItem | undefined;
  onClose: () => void;
};

/**
 * Shows the rename dialog for as long as `id` is set. It closes as soon as a
 * name is submitted, while the save continues.
 */
export function RenameResumeDialog({
  id,
  resume,
  onClose,
}: RenameResumeDialogProps) {
  const rename = useMutation(resumeMutations.rename());

  function handleSubmit(body: UpdateResumeRequestBody) {
    // An unchanged name is not sent, so the resume is not marked as edited.
    if (id && body.name !== resume?.name) rename.mutate({ id, ...body });
    onClose();
  }

  return (
    <Modal.Backdrop variant="blur" isOpen={id !== null} onOpenChange={onClose}>
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-sm">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Rename resume</Modal.Heading>
            <ResumeSummary resume={resume} />
          </Modal.Header>
          <RenameResumeForm name={resume?.name ?? ''} onSubmit={handleSubmit} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
