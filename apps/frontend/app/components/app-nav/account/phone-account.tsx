import { Button } from '@heroui/react';

import glass from '../glass.module.css';
import { AccountAvatar } from './account-avatar';
import { AccountMenu } from './account-menu';
import { useAccount } from './use-account';

type PhoneAccountProps = {
  className: string;
  iconClassName: string;
};

/** Shows the user's photo as the last item of the phone bar. It opens the account menu. */
export function PhoneAccount({ className, iconClassName }: PhoneAccountProps) {
  const { isLoaded, name } = useAccount();

  return (
    <AccountMenu
      align="end"
      triggerHeight={66}
      panelClassName={`${glass.glass} ${glass.solid}`}
    >
      <Button
        variant="ghost"
        aria-label={`Account menu for ${name}`}
        isDisabled={!isLoaded}
        className={className}
      >
        <span className={iconClassName}>
          <AccountAvatar className="size-full" />
        </span>
        Account
      </Button>
    </AccountMenu>
  );
}
