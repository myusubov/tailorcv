import { useState, type CSSProperties, type ReactNode } from 'react';
import { Popover } from '@heroui/react';

import styles from './account-menu.module.css';
import { AccountPanel } from './account-panel';

const ALIGNMENTS = {
  start: { placement: 'top start', className: styles.fromLeft },
  end: { placement: 'top end', className: styles.fromRight },
} as const;

type AccountMenuProps = {
  /** The side of the trigger that the panel lines up with. */
  align: keyof typeof ALIGNMENTS;
  /** In pixels. Must match the trigger, because the panel opens on top of it. */
  triggerHeight: number;
  /** Replaces the panel's plain solid look. */
  panelClassName?: string;
  /** The button that opens the menu. */
  children: ReactNode;
};

/** Opens the account panel out of the button passed as its child. */
export function AccountMenu({
  align,
  triggerHeight,
  panelClassName = '',
  children,
}: AccountMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { placement, className } = ALIGNMENTS[align];

  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
      {children}

      <Popover.Content
        placement={placement}
        // A negative offset moves the panel down until it covers the trigger.
        offset={-triggerHeight}
        className={`${styles.panel} ${className} ${panelClassName}`}
        style={{ '--trigger-height': `${triggerHeight}px` } as CSSProperties}
      >
        <Popover.Dialog aria-label="Account menu" className="p-0">
          <AccountPanel onClose={() => setIsOpen(false)} />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
