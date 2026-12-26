import { requireOnboardedUser } from '@/lib/auth/guards';

export default async function SettingsPage() {
  await requireOnboardedUser();

  return null;
}
