import { Button, Dropdown, Label } from '@heroui/react';
import { Icon } from '@iconify/react';

/** Opens the resume's actions. The actions do nothing yet. */
export function ResumeCardMenu({ resumeName }: { resumeName: string }) {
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
          <Dropdown.Item id="rename" textValue="Rename">
            <Icon icon="lucide:pencil" className="size-4 shrink-0" />
            <Label>Rename</Label>
          </Dropdown.Item>
          <Dropdown.Item id="duplicate" textValue="Duplicate">
            <Icon icon="lucide:copy" className="size-4 shrink-0" />
            <Label>Duplicate</Label>
          </Dropdown.Item>
          <Dropdown.Item id="download" textValue="Download PDF">
            <Icon icon="lucide:download" className="size-4 shrink-0" />
            <Label>Download PDF</Label>
          </Dropdown.Item>
          <Dropdown.Item id="delete" textValue="Delete" variant="danger">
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
