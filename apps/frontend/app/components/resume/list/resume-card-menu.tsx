import { Button, Dropdown, Label } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useMutation } from '@tanstack/react-query';

import { resumeMutations } from '@/lib/queries/resumes.queries';
import type { ResumeListItem } from '@/lib/types/resumes';

type ResumeCardMenuProps = {
  resumeId: string;
  resumeName: string;
  status: ResumeListItem['status'];
  onRename: () => void;
  onDelete: () => void;
};

/** Opens the resume's actions and duplicates it. Download PDF does nothing yet. */
export function ResumeCardMenu({
  resumeId,
  resumeName,
  status,
  onRename,
  onDelete,
}: ResumeCardMenuProps) {
  const duplicateMutation = useMutation(resumeMutations.duplicate());

  return (
    <Dropdown>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={`Actions for ${resumeName}`}
        className="text-muted -mt-1 -mr-2 shrink-0"
      >
        <Icon icon="lucide:ellipsis" className="size-5" />
      </Button>
      <Dropdown.Popover placement="bottom end" className="min-w-46">
        <Dropdown.Menu aria-label={`Actions for ${resumeName}`}>
          <Dropdown.Item id="rename" textValue="Rename" onAction={onRename}>
            <Icon icon="lucide:pencil" className="size-4 shrink-0" />
            <Label>Rename</Label>
          </Dropdown.Item>
          {status === 'READY' && (
            <>
              <Dropdown.Item
                id="duplicate"
                textValue="Duplicate"
                isDisabled={duplicateMutation.isPending}
                // A new key per click: clicking again later means another copy.
                onAction={() =>
                  duplicateMutation.mutate({
                    id: resumeId,
                    idempotencyKey: crypto.randomUUID(),
                  })
                }
              >
                <Icon icon="lucide:copy" className="size-4 shrink-0" />
                <Label>Duplicate</Label>
              </Dropdown.Item>
              <Dropdown.Item id="download" textValue="Download PDF">
                <Icon icon="lucide:download" className="size-4 shrink-0" />
                <Label>Download PDF</Label>
              </Dropdown.Item>
            </>
          )}
          <Dropdown.Item
            id="delete"
            textValue="Delete"
            variant="danger"
            onAction={onDelete}
          >
            <Icon
              icon="lucide:trash-2"
              className="text-danger size-4 shrink-0"
            />
            <Label>Delete</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
