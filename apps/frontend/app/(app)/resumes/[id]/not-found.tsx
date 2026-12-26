import { buttonVariants } from '@heroui/react';
import Link from 'next/link';

import { ErrorState } from '@/app/components/ui/error-state';
import { ROUTES } from '@/lib/config/constants';

/** Shown when the resume does not exist or belongs to another account. */
export default function ResumeNotFound() {
  return (
    <main>
      <ErrorState
        placement="page"
        image="/images/errors/empty-hanger.svg"
        title="We couldn’t find this resume"
        description="It may have been deleted, or the link may be wrong. If you made it with another account, sign in with that one."
        action={
          <Link
            href={ROUTES.RESUMES}
            className={buttonVariants({ size: 'lg' })}
          >
            Go to your resumes
          </Link>
        }
      />
    </main>
  );
}
