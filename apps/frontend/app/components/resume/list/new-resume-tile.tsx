import Link from 'next/link';
import { Icon } from '@iconify/react';

import { ROUTES } from '@/lib/config/constants';

/** Shows the empty page that starts a new resume. It opens the onboarding flow for now. */
export function NewResumeTile() {
  return (
    <Link
      href={ROUTES.ONBOARDING}
      className="border-border text-muted hover:border-accent hover:text-accent focus-visible:outline-focus flex aspect-170/220 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[0.5rem] border-2 border-dashed text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <Icon icon="lucide:plus" className="size-6.5" />
      New resume
    </Link>
  );
}
