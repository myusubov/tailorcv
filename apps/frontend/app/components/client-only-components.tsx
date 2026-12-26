'use client';

import { useAuth } from '@clerk/nextjs';
import dynamic from 'next/dynamic';
import { useSelectedLayoutSegment } from 'next/navigation';

import { config } from '@/lib/config';

const DevLogoutButton = dynamic(
  () => import('./dev-logout-button').then((mod) => mod.DevLogoutButton),
  { ssr: false },
);

const DevProfileButton = dynamic(
  () => import('./dev-profile-button').then((mod) => mod.DevProfileButton),
  { ssr: false },
);

const ThemeToggle = dynamic(
  () => import('./theme-toggle').then((mod) => mod.ThemeToggle),
  { ssr: false },
);

/** Adds the floating theme button and, outside production, the dev account buttons. */
export function ClientOnlyComponents() {
  const { isLoaded, isSignedIn } = useAuth();
  const isInApp = useSelectedLayoutSegment() === '(app)';

  // The account menu offers the same actions there, and these buttons would cover it.
  if (isInApp) return null;

  return (
    <>
      {!config.isProd && isLoaded && isSignedIn ? (
        <>
          <DevProfileButton />
          <DevLogoutButton />
        </>
      ) : null}
      <ThemeToggle />
    </>
  );
}
