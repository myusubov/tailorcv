import { AlertDialog, Button } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';

import { resumeMutations } from '@/lib/queries/resumes.queries';
import type { ResumeListItem } from '@/lib/types/resumes';

import { DeleteResumeArt } from './delete-resume-art';
import { ResumeSummary } from './resume-summary';

type DeleteResumeDialogProps = {
  id: string | null;
  resume: ResumeListItem | undefined;
  onClose: () => void;
};

/**
 * Asks to confirm a deletion for as long as `id` is set. It closes as soon as
 * it is confirmed, while the deletion continues.
 */
export function DeleteResumeDialog({
  id,
  resume,
  onClose,
}: DeleteResumeDialogProps) {
  const remove = useMutation(resumeMutations.delete());

  function handleDelete() {
    if (id) remove.mutate(id);
    onClose();
  }

  return (
    <AlertDialog.Backdrop
      variant="blur"
      isOpen={id !== null}
      onOpenChange={onClose}
      isKeyboardDismissDisabled={false}
    >
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-sm">
          <AlertDialog.Header>
            <DeleteResumeArt />
            <AlertDialog.Heading>Delete resume?</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body className="flex flex-col gap-3">
            <ResumeSummary resume={resume} showName />
            <p>This resume will be permanently deleted.</p>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button slot="close" variant="secondary">
              Cancel
            </Button>
            <Button variant="danger" onPress={handleDelete}>
              Delete
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
