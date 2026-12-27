import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Signing in' };

export default function SSOCallbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
