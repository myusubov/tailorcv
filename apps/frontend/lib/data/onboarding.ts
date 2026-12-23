import 'server-only';

import { backendRequest } from '@/lib/api/backend';
import type { GetOnboardingStatusOutput } from '@/lib/types/onboarding';

export function getOnboardingStatus() {
  return backendRequest<GetOnboardingStatusOutput>('onboarding/status');
}
