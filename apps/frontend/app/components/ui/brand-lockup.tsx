import Image from 'next/image';

import { LOGOS } from '@/lib/config/constants';

/** Renders the TailorCV mark and name side by side, in the colors of the current theme. */
export function BrandLockup() {
  return (
    <div className="flex items-center gap-2">
      <Image
        src={LOGOS.TAILORCV_PRIMARY}
        alt=""
        width={24}
        height={24}
        unoptimized
        className="dark:hidden"
      />
      <Image
        src={LOGOS.TAILORCV_INVERSE}
        alt=""
        width={24}
        height={24}
        unoptimized
        className="hidden dark:block"
      />
      <span className="text-foreground font-landing text-lg font-bold tracking-tight">
        TailorCV
      </span>
    </div>
  );
}
