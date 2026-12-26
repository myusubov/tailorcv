import { Avatar } from '@heroui/react';

import { useAccount } from './use-account';

/** Shows the user's photo, or their initial when they have none. Hidden from screen readers. */
export function AccountAvatar({ className }: { className: string }) {
  const { initial, photoUrl } = useAccount();

  return (
    <Avatar
      aria-hidden="true"
      color="accent"
      variant="soft"
      className={`rounded-full ${className}`}
    >
      {photoUrl && <Avatar.Image src={photoUrl} alt="" />}
      <Avatar.Fallback className="text-[0.8125rem] font-semibold">
        {initial}
      </Avatar.Fallback>
    </Avatar>
  );
}
