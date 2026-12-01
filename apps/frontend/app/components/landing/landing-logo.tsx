import Image from 'next/image';
import Link from 'next/link';

import { LOGOS } from '@/lib/config/constants';

/** Renders the jacket mark and wordmark as a link home, sized for the landing header and footer. */
export function LandingLogo() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 rounded-sm text-landing-ink"
    >
      {/* The visible wordmark names the link, so the mark is decorative. */}
      <Image
        src={LOGOS.TAILORCV_PRIMARY}
        alt=""
        width={28}
        height={28}
        unoptimized
      />
      <span className="landing-display text-[1.1875rem] leading-none">
        TailorCV
      </span>
    </Link>
  );
}
