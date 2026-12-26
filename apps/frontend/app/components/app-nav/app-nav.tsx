'use client';

import { startTransition, useOptimistic } from 'react';
import type { Route } from 'next';
import { usePathname, useRouter } from 'next/navigation';

import { NAV_ITEMS } from './nav-items';
import { PhoneBar } from './phone-bar';
import { Sidebar } from './sidebar';

function isInSection({ path, href }: { path: string; href: string }) {
  return path === href || path.startsWith(`${href}/`);
}

/**
 * Shows the app's main navigation: a bar at the bottom on small screens and a sidebar
 * from 1024px. CSS hides the one that is not in use. Both are fixed to the window,
 * so the layout must leave room for them.
 */
export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [shownPath, setShownPath] = useOptimistic(pathname);

  const currentIndex = NAV_ITEMS.findIndex(({ href }) =>
    isInSection({ path: shownPath, href }),
  );

  const openPage = (href: Route) => {
    startTransition(() => {
      setShownPath(href);
      router.push(href);
    });
  };

  return (
    <>
      <PhoneBar currentIndex={currentIndex} onOpen={openPage} />
      <Sidebar currentIndex={currentIndex} onOpen={openPage} />
    </>
  );
}
