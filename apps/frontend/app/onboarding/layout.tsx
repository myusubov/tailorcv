import { Suspense } from 'react';

import { OnboardingGate } from '@/app/components/onboarding/onboarding-gate';
import { GlobalLoading } from '@/app/components/ui/global-loading';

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
