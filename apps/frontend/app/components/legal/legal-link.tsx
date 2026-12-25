import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

interface LegalLinkProps {
  href: Route;
  children: ReactNode;
}

/** Renders an underlined link inside the text of the legal pages. */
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
