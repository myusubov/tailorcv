import { useState } from 'react';
import NextLink from 'next/link';
import {
  Form,
  TextField,
  Label,
  Input,
  Button,
  FieldError,
  Spinner,
} from '@heroui/react';
import { Icon } from '@iconify/react';
import { Control, Controller, useWatch } from 'react-hook-form';
import type { LoginAuthNotice } from '@/lib/auth/login-auth-reason';
import { ROUTES } from '@/lib/config/constants';
import { LoginFormValues } from '@/lib/schemas/auth';

import { AuthSocialActions } from '../auth-social-actions';
import { PasswordInput } from '../password-input';

interface LoginFormViewProps {
  control: Control<LoginFormValues>;
  isSubmitting: boolean;
  googleLoading: boolean;
  appleLoading: boolean;
  authNotice: LoginAuthNotice | null;
  onSubmit: () => void;
  onGoogleSignIn: () => void;
  onAppleSignIn: () => void;
}

/**
 * Renders the login form, OAuth buttons and recovery notice that sit inside `AuthCard`.
 * A notice's recovery action is styled as a primary button because it blocks the next sign-in step.
 */
export function LoginFormView({
  control,
  isSubmitting,
  googleLoading,
  appleLoading,
  authNotice,
  onSubmit,
  onGoogleSignIn,
  onAppleSignIn,
}: LoginFormViewProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const emailValue = useWatch({ control, name: 'email', defaultValue: '' });

  const isAnyAuthActionInProgress =
    isSubmitting || googleLoading || appleLoading;

  return (
    <>
      {authNotice ? (
        <div
          className="border-accent/20 bg-accent/5 flex flex-col gap-3 rounded-xl border p-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start gap-3">
            <Icon
              icon="lucide:shield-alert"
              className="text-accent mt-0.5 size-5 shrink-0"
            />
            <div className="flex flex-col gap-1">
              <p className="text-foreground text-[0.9375rem] font-semibold">
                {authNotice.title}
              </p>
              <p className="text-muted text-sm">{authNotice.description}</p>
            </div>
          </div>

          {authNotice.actionHref && authNotice.actionLabel ? (
            <NextLink
              href={authNotice.actionHref}
              className="bg-accent text-accent-foreground hover:bg-accent-hover rounded-field flex h-11 items-center justify-center gap-2 px-4 text-[0.9375rem] font-semibold transition-colors"
            >
              <Icon icon="lucide:key-round" className="size-4" />
              {authNotice.actionLabel}
            </NextLink>
          ) : null}
        </div>
      ) : null}

      <AuthSocialActions
        loadingVerb="Signing in"
        googleLoading={googleLoading}
        appleLoading={appleLoading}
        isDisabled={isAnyAuthActionInProgress}
        onGoogle={onGoogleSignIn}
        onApple={onAppleSignIn}
      />

      <Form className="flex flex-col gap-4.5" onSubmit={onSubmit}>
        <Controller
          name="email"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              isRequired
              className="w-full gap-1.5"
              isInvalid={!!fieldState.error}
            >
              <Label className="text-[0.9375rem] after:content-none">
                Email
              </Label>
              <Input
                {...field}
                type="email"
                autoComplete="email"
                spellCheck={false}
                className="h-11 text-base"
              />
              {fieldState.error && (
                <FieldError>{fieldState.error.message}</FieldError>
              )}
            </TextField>
          )}
        />

        <Controller
          name="password"
          control={control}
          render={({ field, fieldState }) => (
            <div className="relative">
              <TextField
                isRequired
                className="w-full gap-1.5"
                isInvalid={!!fieldState.error}
              >
                <Label className="text-[0.9375rem] after:content-none">
                  Password
                </Label>
                <PasswordInput
                  {...field}
                  autoComplete="current-password"
                  isVisible={isPasswordVisible}
                  onToggleVisibility={() =>
                    setIsPasswordVisible((prev) => !prev)
                  }
                />
                {fieldState.error && (
                  <FieldError>{fieldState.error.message}</FieldError>
                )}
              </TextField>
              <NextLink
                href={`${ROUTES.FORGOT_PASSWORD}${emailValue ? `?email=${encodeURIComponent(emailValue)}` : ''}`}
                className="text-accent absolute top-0 right-0 text-[0.9375rem] leading-5 font-medium underline-offset-4 hover:underline"
              >
                Forgot password?
              </NextLink>
            </div>
          )}
        />

        <Button
          type="submit"
          fullWidth
          isDisabled={isAnyAuthActionInProgress}
          className="rounded-field mt-1 h-11.5 text-base font-semibold"
        >
          {isSubmitting ? (
            <>
              <Spinner color="current" size="sm" />
              Signing in...
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </Form>

      <p className="text-muted text-center text-[0.9375rem]">
        Don&apos;t have an account?{' '}
        <NextLink
          href={ROUTES.REGISTER}
          className="text-foreground font-semibold underline-offset-4 hover:underline"
        >
          Sign up
        </NextLink>
      </p>
    </>
  );
}
