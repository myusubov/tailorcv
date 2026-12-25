import Image from 'next/image';
import Link from 'next/link';

import { LOGOS } from '@/lib/config/constants';

interface LandingLogoProps {
  isOnDark?: boolean;
}

/** Renders the logo mark and wordmark as a link home, with a white mark on dark backgrounds. */
export function LandingLogo({ isOnDark = false }: LandingLogoProps) {
  return (
    <Link href="/" className="inline-flex items-center gap-2 rounded-sm">
      {/* The visible wordmark names the link, so the mark is decorative. */}
      <Image
        src={isOnDark ? LOGOS.TAILORCV_INVERSE : LOGOS.TAILORCV_PRIMARY}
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
