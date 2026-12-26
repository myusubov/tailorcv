import type { Route } from 'next';
import Link from 'next/link';

import type { NavItem } from './nav-items';

export type NavLinkProps = {
  item: NavItem;
  isCurrent: boolean;
  onOpen: (href: Route) => void;
  className: string;
  iconClassName: string;
};

/** Renders one navigation link. CSS moves its icon on hover and once `aria-current` is set. */
export function NavLink({
  item: { label, href, Icon },
  isCurrent,
  onOpen,
  className,
  iconClassName,
}: NavLinkProps) {
  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={className}
      // Link would navigate outside our transition, and the chosen item would not stay highlighted.
      onNavigate={(event) => {
        event.preventDefault();
        onOpen(href);
      }}
    >
      <span className={iconClassName}>
        <Icon />
      </span>
      {label}
    </Link>
  );
}
