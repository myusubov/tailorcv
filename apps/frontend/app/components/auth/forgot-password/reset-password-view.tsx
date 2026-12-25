'use client';

import { useState } from 'react';
import {
  Form,
  TextField,
  Label,
  Input,
  Button,
  Description,
  FieldError,
  Spinner,
} from '@heroui/react';
import { Control, Controller } from 'react-hook-form';
import { maskEmail2 } from 'maskdata';

import { ResetPasswordFormValues } from '@/lib/schemas/auth';

import { AuthCodeInput } from '../auth-code-input';
import { PasswordInput } from '../password-input';

type ResetPasswordStep = 'verify-code' | 'set-password';

interface ResetPasswordViewProps {
  control: Control<ResetPasswordFormValues>;
  isSubmitting: boolean;
  email: string;
  step: ResetPasswordStep;
  code: string;
  onCodeChange: (code: string) => void;
  onVerifyCode: () => Promise<void>;
  onSetPassword: () => void;
  onResend: () => Promise<void>;
  onBack: () => void;
  isResending: boolean;
  isVerifyingCode: boolean;
  remainingSeconds: number | null;
}

/** Renders the reset-code and new-password steps that sit inside `AuthCard`. */
export function ResetPasswordView({
  control,
  isSubmitting,
  email,
  step,
  code,
  onCodeChange,
  onVerifyCode,
  onSetPassword,
  onResend,
  onBack,
  isResending,
  isVerifyingCode,
  remainingSeconds,
}: ResetPasswordViewProps) {
  const [arePasswordsVisible, setArePasswordsVisible] = useState(false);

  const isVerifyStep = step === 'verify-code';
  const maskedEmail = email ? maskEmail2(email) : '';

  return (
    <>
      <p className="text-muted -mt-3.5 text-center text-[0.9375rem] wrap-break-word">
        {isVerifyStep ? 'We sent a 6-digit code to ' : 'Choose a new password'}
        {!isVerifyStep && maskedEmail ? ' for ' : null}
        <span className="text-foreground font-medium">{maskedEmail}</span>
      </p>

      {isVerifyStep ? (
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            void onVerifyCode();
          }}
          className="flex flex-col gap-6"
        >
          <AuthCodeInput
            label="Reset code"
            value={code}
            onChange={onCodeChange}
          />

          <Button
            type="submit"
            fullWidth
            isDisabled={code.length !== 6 || isVerifyingCode}
            className="rounded-field h-11.5 text-base font-semibold"
          >
            {isVerifyingCode ? (
              <>
                <Spinner color="current" size="sm" />
                Verifying Code...
              </>
            ) : (
              'Verify Code'
            )}
          </Button>
        </Form>
      ) : (
        <Form onSubmit={onSetPassword} className="flex flex-col gap-4.5">
          <Controller
            name="password"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                className="w-full gap-1.5"
                isInvalid={!!fieldState.error}
              >
                <Label className="text-[0.9375rem]">New password</Label>
                <PasswordInput
                  {...field}
                  autoComplete="new-password"
                  isVisible={arePasswordsVisible}
                  onToggleVisibility={() =>
                    setArePasswordsVisible((prev) => !prev)
                  }
                  toggleTarget="both passwords"
                />
                {fieldState.error ? (
                  <FieldError>{fieldState.error.message}</FieldError>
                ) : (
                  <Description className="text-sm">
                    At least 8 characters
                  </Description>
                )}
              </TextField>
            )}
          />

          <Controller
            name="confirmPassword"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                className="w-full gap-1.5"
                isInvalid={!!fieldState.error}
              >
                <Label className="text-[0.9375rem]">Confirm password</Label>
                <Input
                  {...field}
                  type={arePasswordsVisible ? 'text' : 'password'}
                  autoComplete="new-password"
                  spellCheck={false}
                  className="h-11 text-base"
                />
                {fieldState.error ? (
                  <FieldError>{fieldState.error.message}</FieldError>
                ) : null}
              </TextField>
            )}
          />

          <Button
            type="submit"
            fullWidth
            isDisabled={isSubmitting}
            className="rounded-field mt-1 h-11.5 text-base font-semibold"
          >
            {isSubmitting ? (
              <>
                <Spinner color="current" size="sm" />
                Resetting Password...
              </>
            ) : (
              'Reset Password'
            )}
          </Button>
        </Form>
      )}

      <div className="text-muted flex flex-col items-center gap-3 text-[0.9375rem]">
        {isVerifyStep ? (
          <p>
            Didn&apos;t receive the code?{' '}
            <button
              type="button"
              aria-label="Resend reset code"
              className="text-accent cursor-pointer font-medium underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              onClick={onResend}
              disabled={isResending || remainingSeconds !== null}
            >
              {isResending
                ? 'Resending...'
                : remainingSeconds !== null
                  ? `Resend in ${remainingSeconds}s`
                  : 'Resend code'}
            </button>
          </p>
        ) : null}
        <button
          type="button"
          className="cursor-pointer underline-offset-4 hover:underline"
          onClick={onBack}
        >
          Use a different email
        </button>
      </div>
    </>
  );
}
