import Image from 'next/image';
import Link from 'next/link';

import { LOGOS } from '@/lib/config/constants';

/** Renders the jacket mark and wordmark as a link home, for the green landing header and footer. */
export function LandingLogo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 rounded-sm">
      {/* The visible wordmark names the link, so the mark is decorative. */}
      <Image
        src={LOGOS.TAILORCV_INVERSE}
        alt=""
        width={28}
        height={28}
        unoptimized
      />
      <span className="landing-display text-[1.375rem] leading-none">
        TailorCV
      </span>
    </Link>
  );
}
