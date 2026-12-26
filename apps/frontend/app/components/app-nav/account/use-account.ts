import { useUser } from '@clerk/nextjs';

/** Returns what the account menu shows about the signed-in user. */
export function useAccount() {
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress ?? '';
  // Sign-up never asks for a name, so many accounts have only an email.
  const name = user?.fullName || email;

  return {
    isLoaded: Boolean(user),
    name,
    email,
    initial: name.charAt(0).toUpperCase(),
    photoUrl: user?.hasImage ? user.imageUrl : undefined,
  };
}
