'use client';

import { HandleSSOCallback } from '@clerk/nextjs';
import { Button, Spinner } from '@heroui/react';

import { useSSOCallback } from '@/app/components/auth/sso-callback/use-sso-callback';

export default function SSOCallbackPage() {
  const { handlers, isSlow, goToLogin } = useSSOCallback();

  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-6">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div role="status" className="flex flex-col gap-3">
          <h1 className="text-lg font-semibold">
            {isSlow ? 'Sign in is taking too long' : 'Finishing sign in…'}
          </h1>
          <p className="text-muted text-sm">
            {isSlow
              ? 'It may have failed. Go back to login and try again.'
              : 'You’ll be redirected automatically once the sign-in is complete.'}
          </p>
        </div>
        {isSlow ? (
          <Button onPress={goToLogin}>Back to login</Button>
        ) : (
          <Spinner color="current" size="lg" />
        )}
        {/* Stays mounted when slow: it can still finish, and it holds Clerk's captcha. */}
        <HandleSSOCallback {...handlers} />
      </div>
    </div>
  );
}
