import { requireUser } from '@/lib/auth/guards';

/** Renders the onboarding pages for signed-in users, including those who completed onboarding. */
export async function OnboardingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  // Not `requireNotOnboardedUser` for now, because "New resume" reuses this flow.
  await requireUser();

  return children;
}
