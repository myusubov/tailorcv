import { Button } from '@heroui/react';
import { Icon } from '@iconify/react';

import { AccountAvatar } from './account-avatar';
import { AccountMenu } from './account-menu';
import { useAccount } from './use-account';

/** Shows the user's photo and name as a sidebar row that opens the account menu. */
export function SidebarAccount() {
  const { isLoaded, name } = useAccount();

  return (
    <AccountMenu align="start" triggerHeight={48}>
      <Button
        fullWidth
        variant="ghost"
        aria-label={`Account menu for ${name}`}
        isDisabled={!isLoaded}
        className="bg-foreground/5 hover:bg-foreground/10 h-12 justify-start gap-2.5 rounded-[18px] px-2 text-[0.9375rem] font-medium aria-expanded:opacity-0"
      >
        <AccountAvatar className="size-8" />
        <span className="min-w-0 flex-1 truncate text-left">{name}</span>
        <Icon
          icon="lucide:chevrons-up-down"
          className="text-muted mr-1 size-4"
        />
      </Button>
    </AccountMenu>
  );
}
