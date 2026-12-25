import NextLink from 'next/link';
import { Button, Form, Spinner } from '@heroui/react';
import type { Control } from 'react-hook-form';

import { ROUTES } from '@/lib/config/constants';
import type { RegisterFormValues } from '@/lib/schemas/auth';

import { AuthSocialActions } from '../auth-social-actions';
import { RegisterFields } from './register-fields';
import { RegisterTermsField } from './register-terms-field';

export interface RegisterFormViewProps {
  control: Control<RegisterFormValues>;
  googleLoading: boolean;
  appleLoading: boolean;
  isSubmitting: boolean;
  isAnyAuthActionInProgress: boolean;
  onSubmit: () => void;
  onGoogleSignUp: () => void;
  onAppleSignUp: () => void;
}

/** Renders the registration form and OAuth buttons that sit inside `AuthCard`. */
export function RegisterFormView({
  control,
  googleLoading,
  appleLoading,
  isSubmitting,
  isAnyAuthActionInProgress,
  onSubmit,
  onGoogleSignUp,
  onAppleSignUp,
}: RegisterFormViewProps) {
  return (
    <>
      <AuthSocialActions
        loadingVerb="Signing up"
        googleLoading={googleLoading}
        appleLoading={appleLoading}
        isDisabled={isAnyAuthActionInProgress}
        onGoogle={onGoogleSignUp}
        onApple={onAppleSignUp}
      />

      <Form className="flex flex-col gap-4.5" onSubmit={onSubmit}>
        <RegisterFields control={control} />
        <RegisterTermsField control={control} />

        <div>
          {/* Clerk mounts its bot check here. Grouped with the button so it adds no gap while empty. */}
          <div id="clerk-captcha" />
          <Button
            type="submit"
            fullWidth
            isDisabled={isAnyAuthActionInProgress}
            className="rounded-field h-11.5 text-base font-semibold"
          >
            {isSubmitting ? (
              <>
                <Spinner color="current" size="sm" />
                Creating account...
              </>
            ) : (
              'Create account'
            )}
          </Button>
        </div>
      </Form>

      <p className="text-muted text-center text-[0.9375rem]">
        Already have an account?{' '}
        <NextLink
          href={ROUTES.LOGIN}
          className="text-foreground font-semibold underline-offset-4 hover:underline"
        >
          Sign in
        </NextLink>
      </p>
    </>
  );
}
