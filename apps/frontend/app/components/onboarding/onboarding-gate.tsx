import { requireNotOnboardedUser } from '@/lib/auth/guards';

/** Renders the onboarding pages only for signed-in users who have not completed onboarding. */
export async function OnboardingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireNotOnboardedUser();

  return children;
}
