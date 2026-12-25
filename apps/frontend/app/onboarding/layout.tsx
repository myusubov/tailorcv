import { Suspense } from 'react';

import { GlobalLoading } from '@/app/components/ui/global-loading';
import { requireUser } from '@/lib/auth/guards';

// Temporarily open to users who finished onboarding. Restore requireNotOnboardedUser
// once /resumes exists.
async function OnboardingGate({ children }: { children: React.ReactNode }) {
  await requireUser();

  return children;
}

export default function OnboardingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<GlobalLoading title="Checking your account…" />}>
      <OnboardingGate>{children}</OnboardingGate>
    </Suspense>
  );
}
