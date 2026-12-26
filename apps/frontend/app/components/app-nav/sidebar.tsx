import type { Route } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@heroui/react';
import { Icon } from '@iconify/react';

import { BrandLockup } from '@/app/components/ui/brand-lockup';
import { ROUTES } from '@/lib/config/constants';

import { SidebarAccount } from './account/sidebar-account';
import { NAV_ITEMS } from './nav-items';
import { NavLink } from './nav-link';

type SidebarProps = {
  currentIndex: number;
  onOpen: (href: Route) => void;
};

/** Shows the navigation as a floating panel on the left from 1024px. */
export function Sidebar({ currentIndex, onOpen }: SidebarProps) {
  return (
    <div className="bg-surface border-border fixed inset-y-3 left-3 z-40 hidden w-57.5 flex-col overflow-y-auto rounded-[28px] border px-3 pt-5.5 pb-3 shadow-sm lg:flex">
      <div className="px-2.5">
        <BrandLockup />
      </div>

      <Link
        href={ROUTES.ONBOARDING}
        className={buttonVariants({
          fullWidth: true,
          className:
            'mt-5.5 mb-4.5 h-11 shrink-0 gap-2 rounded-[18px] text-[0.9375rem] font-semibold',
        })}
      >
        <Icon icon="lucide:plus" className="size-4.5" />
        New tailored resume
      </Link>

      <nav aria-label="Main" className="relative flex flex-col gap-1">
        {currentIndex >= 0 && (
          <span
            aria-hidden="true"
            className="bg-accent-soft absolute inset-x-0 top-0 h-11.5 rounded-[18px] transition-[translate] duration-200 ease-out motion-reduce:transition-none"
            // One step is the height of an item plus the gap below it.
            style={{ translate: `0 calc(${currentIndex} * (100% + 0.25rem))` }}
          />
        )}

        {NAV_ITEMS.map((item, index) => (
          <NavLink
            key={item.href}
            item={item}
            isCurrent={index === currentIndex}
            onOpen={onOpen}
            className="text-muted hover:text-foreground aria-[current=page]:text-accent focus-visible:outline-focus relative flex h-11.5 items-center gap-3 rounded-[18px] px-3 text-[0.9375rem] font-medium transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 aria-[current=page]:font-semibold"
            iconClassName="size-6"
          />
        ))}
      </nav>

      <div className="mt-auto pt-4">
        <SidebarAccount />
      </div>
    </div>
  );
}
