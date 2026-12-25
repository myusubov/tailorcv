import { requireUser } from '@/lib/auth/guards';

/** Renders the onboarding pages for signed-in users only. */
export async function OnboardingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  // Temporarily open to users who finished onboarding. Restore requireNotOnboardedUser
  // once /resumes exists.
  await requireUser();

  return children;
}
