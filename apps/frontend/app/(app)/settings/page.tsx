import type { Metadata } from 'next';

import { requireOnboardedUser } from '@/lib/auth/guards';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  await requireOnboardedUser();

  return null;
}
