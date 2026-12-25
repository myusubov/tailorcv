import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { LOGOS } from '@/lib/config/constants';

interface AuthCardProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * Renders a full-page auth screen as one centered card: the form beside decorative artwork.
 * Below the `md` breakpoint the artwork becomes a short strip above the form.
 */
export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <main className="bg-background flex min-h-svh items-center justify-center p-4 md:px-6 md:py-10">
      <div className="auth-card border-border bg-surface flex w-full max-w-md flex-col-reverse overflow-hidden rounded-2xl border md:min-h-142 md:max-w-230 md:flex-row">
        <div className="flex min-w-0 flex-col justify-center gap-4.5 px-5.5 pt-7 pb-7.5 md:flex-1 md:p-10">
          {/* Not bg-accent: accent turns pale pink in dark mode, where the white mark would not show. */}
          <Link
            href="/"
            aria-label="TailorCV home"
            className="bg-landing-action flex size-12 items-center justify-center self-center rounded-xl transition-opacity hover:opacity-90"
          >
            <Image
              src={LOGOS.TAILORCV_INVERSE}
              alt=""
              width={28}
              height={28}
              unoptimized
            />
          </Link>

          <div className="mb-1 flex flex-col gap-2 text-center">
            <h1 className="auth-display text-foreground text-[2rem] leading-[1.05]">
              {title}
            </h1>
            {description ? (
              <p className="text-muted text-[0.9375rem]">{description}</p>
            ) : null}
          </div>

          {children}
        </div>

        <div className="relative h-33 md:h-auto md:flex-1">
          <Image
            src="/images/auth/auth-artwork.webp"
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 768px) 460px, 100vw"
            className="object-cover object-[50%_38%] md:object-center dark:brightness-80"
          />
        </div>
      </div>
    </main>
  );
}
