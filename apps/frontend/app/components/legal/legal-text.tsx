import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

interface LegalListProps {
  children: ReactNode;
}

export function LegalList({ children }: LegalListProps) {
  return <ul className="flex list-['—__'] flex-col gap-2 pl-8">{children}</ul>;
}

interface LegalLinkProps {
  href: Route;
  children: ReactNode;
}

export function LegalLink({ href, children }: LegalLinkProps) {
  return (
    <Link
      href={href}
      className="hover:text-landing-action rounded-sm underline underline-offset-4 transition-colors"
    >
      {children}
    </Link>
  );
}
