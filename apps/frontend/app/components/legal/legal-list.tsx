import type { ReactNode } from 'react';

interface LegalListProps {
  children: ReactNode;
}

/** Renders a dash-marked list for the legal pages. */
export function LegalList({ children }: LegalListProps) {
  return <ul className="flex list-['—__'] flex-col gap-2 pl-8">{children}</ul>;
}
