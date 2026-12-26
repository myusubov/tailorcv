import { useState } from 'react';
import { useClerk } from '@clerk/nextjs';
import { Button, Separator, Spinner } from '@heroui/react';
import { Icon } from '@iconify/react';

import { config } from '@/lib/config';
import { showErrorToast } from '@/lib/utils/error-toast';

import { AccountAvatar } from './account-avatar';
import { CLERK_PROFILE_APPEARANCE } from './clerk-profile-appearance';
import { ThemePicker } from './theme-picker';
import { useAccount } from './use-account';

const ACTION_CLASS_NAME =
  'h-11 justify-start gap-3 rounded-[14px] px-3 text-[0.9375rem] font-medium';

/** Shows the theme choice, the account actions and who is signed in. */
export function AccountPanel({ onClose }: { onClose: () => void }) {
  const clerk = useClerk();
  const { name, email } = useAccount();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const manageAccount = () => {
    onClose();
    clerk.openUserProfile({ appearance: CLERK_PROFILE_APPEARANCE });
  };

  const signOut = async () => {
    setIsSigningOut(true);
    try {
      await clerk.signOut({ redirectUrl: config.auth.afterSignOutUrl });
    } catch {
      setIsSigningOut(false);
      // On phones the open menu would cover the toast.
      onClose();
      showErrorToast({
        code: 'SIGN_OUT_FAILED',
        message: 'We could not sign you out. Please try again.',
      });
    }
  };

  return (
    <>
      <div className="flex flex-col gap-1 p-2">
        <div className="pb-1">
          <ThemePicker />
        </div>

        <Button
          fullWidth
          variant="ghost"
          className={ACTION_CLASS_NAME}
          onPress={manageAccount}
        >
          <Icon icon="lucide:user-cog" className="size-5" />
          Manage account
        </Button>

        <Separator />

        <Button
          fullWidth
          variant="ghost"
          className={ACTION_CLASS_NAME}
          isDisabled={isSigningOut}
          onPress={signOut}
        >
          {isSigningOut ? (
            <Spinner color="current" size="sm" />
          ) : (
            <Icon icon="lucide:log-out" className="size-5" />
          )}
          {isSigningOut ? 'Signing out' : 'Sign out'}
        </Button>

        <Separator />
      </div>

      {/* Matches the sidebar's account row, which this row covers while the menu is open. */}
      <div className="flex h-12 items-center gap-2.5 px-2">
        <AccountAvatar className="size-8" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[0.9375rem] font-medium">{name}</p>
          {name !== email && (
            <p className="text-muted truncate text-[0.8125rem]">{email}</p>
          )}
        </div>
        <Button
          isIconOnly
          aria-label="Close account menu"
          size="sm"
          variant="ghost"
          className="rounded-full"
          onPress={onClose}
        >
          <Icon icon="lucide:chevron-down" className="size-4" />
        </Button>
      </div>
    </>
  );
}
