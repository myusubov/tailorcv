'use client';

import { useClerk } from '@clerk/nextjs';
import { Button } from '@heroui/react';
import { Icon } from '@iconify/react';

/** Adds a floating button that opens Clerk's `UserProfile` modal. */
export function DevProfileButton() {
  const clerk = useClerk();

  return (
    <div className="fixed right-6 bottom-20 z-50">
      <Button
        aria-label="Open user profile"
        isIconOnly
        onPress={() => clerk.openUserProfile()}
        className="shadow-lg transition-transform hover:scale-105 active:scale-95"
      >
        <Icon icon="lucide:user" className="size-4" />
      </Button>
    </div>
  );
}
