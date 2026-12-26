import { Button, Dropdown, Label } from '@heroui/react';
import { Icon } from '@iconify/react';

import type { AnalysisListItem } from '@/lib/types/analyses';

type ProjectCardMenuProps = Pick<AnalysisListItem, 'name' | 'htmlUrl'>;

/** Opens the project's actions. "Re-analyze" does nothing yet. */
export function ProjectCardMenu({ name, htmlUrl }: ProjectCardMenuProps) {
  return (
    <Dropdown>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={`Actions for ${name}`}
        className="text-muted -mt-1.5 -mr-2 shrink-0"
      >
        <Icon icon="lucide:ellipsis" className="size-5" />
      </Button>
      <Dropdown.Popover placement="bottom end" className="min-w-46">
        <Dropdown.Menu aria-label={`Actions for ${name}`}>
          <Dropdown.Item id="reanalyze" textValue="Re-analyze">
            <Icon icon="lucide:refresh-cw" className="size-4 shrink-0" />
            <Label>Re-analyze</Label>
          </Dropdown.Item>
          <Dropdown.Item
            id="github"
            textValue="Open on GitHub"
            href={htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon icon="lucide:external-link" className="size-4 shrink-0" />
            <Label>Open on GitHub</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
