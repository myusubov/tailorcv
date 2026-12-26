'use client';

import {
  type HandleSSOCallback,
  useClerk,
  useSignIn,
  useSignUp,
} from '@clerk/nextjs';
import { toast } from '@heroui/react';
import { useRouter } from 'next/navigation';
import { type ComponentProps, useEffect, useRef, useState } from 'react';

import {
  buildLoginUrl,
  type LoginAuthReason,
} from '@/lib/auth/login-auth-reason';
import {
  getReturnUrl,
  isLoginSSOCallback,
  keepReturnUrl,
} from '@/lib/auth/return-url';
import { config } from '@/lib/config';
import { ROUTES } from '@/lib/config/constants';

type SSOCallbackHandlers = ComponentProps<typeof HandleSSOCallback>;
type SignInResource = ReturnType<typeof useSignIn>['signIn'];
type SignUpResource = ReturnType<typeof useSignUp>['signUp'];

interface UseSSOCallbackResult {
  handlers: SSOCallbackHandlers;
  /** `true` when the visitor is still here after 10 seconds. */
  isSlow: boolean;
  goToLogin: () => void;
}

const SLOW_AFTER_MS = 10_000;

const LOGIN_REASON_BY_STATUS: Partial<
  Record<NonNullable<SignInResource['status']>, LoginAuthReason>
> = {
  needs_first_factor: 'primary_required',
  needs_second_factor: 'second_factor_required',
  needs_new_password: 'reset_password_required',
};

function hasNothingToFinish({
  signIn,
  signUp,
}: {
  signIn: SignInResource;
  signUp: SignUpResource;
}): boolean {
  const isSignInIdle =
    signIn.status === 'needs_identifier' &&
    !signIn.isTransferable &&
    !signIn.existingSession &&
    !signIn.protectCheck;

  const isSignUpIdle =
    signUp.status !== 'complete' &&
    !signUp.isTransferable &&
    !signUp.existingSession &&
    !signUp.protectCheck &&
    (isLoginSSOCallback() || !signUp.verifications.externalAccount.status);

  return isSignInIdle && isSignUpIdle;
}

/**
 * Returns the navigation handlers for Clerk's `HandleSSOCallback`. Also sends the
 * visitor to login when there is nothing to finish, such as a cancelled Google login.
 */
export function useSSOCallback(): UseSSOCallbackResult {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const hasChecked = useRef(false);
  const [isSlow, setIsSlow] = useState(false);

  // `HandleSSOCallback` drops Clerk's error when the last step fails and calls no
  // handler, so waiting too long is the only sign of it.
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!clerk.loaded || hasChecked.current) return;
    // Check only once: finishing a sign-in clears these resources, which would
    // look like "nothing to finish" and pull the user back to login.
    hasChecked.current = true;

    // `HandleSSOCallback` calls no handler in this state, so the page would hang.
    if (!hasNothingToFinish({ signIn, signUp })) return;

    if (signIn.firstFactorVerification.error) {
      toast.danger('Sign in was not completed. Please try again.');
    }
    router.replace(keepReturnUrl(ROUTES.LOGIN));
  }, [clerk, clerk.loaded, signIn, signUp, router]);

  const handlers: SSOCallbackHandlers = {
    navigateToApp: ({ session, decorateUrl }) => {
      if (session?.currentTask) return;

      const isNewUser = signUp.status === 'complete';
      const url = decorateUrl(
        isNewUser ? config.auth.afterSignUpUrl : getReturnUrl(),
      );
      if (url.startsWith('http')) {
        window.location.href = url;
      } else {
        router.replace(url);
      }
    },
    navigateToSignIn: () => {
      const reason = signIn.status
        ? LOGIN_REASON_BY_STATUS[signIn.status]
        : undefined;

      if (!reason) {
        toast.danger('Sign in was not completed. Please try again.');
      }
      router.replace(keepReturnUrl(buildLoginUrl({ reason })));
    },
    navigateToSignUp: () => {
      toast.danger('Your account was not created. Please try again.');
      router.replace(ROUTES.REGISTER);
    },
  };

  return {
    handlers,
    isSlow,
    goToLogin: () => router.replace(keepReturnUrl(ROUTES.LOGIN)),
  };
}
