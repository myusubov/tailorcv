'use client';

import { Button, Spinner } from '@heroui/react';

import { AuthCodeInput } from './auth-code-input';

export interface RegistrationVerificationViewProps {
  code: string;
  email: string;
  isResending: boolean;
  isVerifying: boolean;
  onCodeChange: (code: string) => void;
  onGoBack: () => void;
  onResend: () => Promise<void>;
  onSubmit: (event: React.FormEvent) => Promise<void>;
}

/** Renders the sign-up email-code form that sits inside `AuthCard`. */
export function RegistrationVerificationView({
  code,
  email,
  isResending,
  isVerifying,
  onCodeChange,
  onGoBack,
  onResend,
  onSubmit,
}: RegistrationVerificationViewProps) {
  return (
    <>
      <p className="text-muted -mt-3.5 text-center text-[0.9375rem] wrap-break-word">
        We sent a 6-digit code to{' '}
        <span className="text-foreground font-medium">{email}</span>
      </p>

      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <AuthCodeInput
          label="Verification code"
          value={code}
          onChange={onCodeChange}
        />

        <Button
          type="submit"
          fullWidth
          isDisabled={code.length !== 6 || isVerifying || isResending}
          className="rounded-field h-11.5 text-base font-semibold"
        >
          {isVerifying ? (
            <>
              <Spinner color="current" size="sm" />
              Verifying...
            </>
          ) : (
            'Verify Email'
          )}
        </Button>
      </form>

      <div className="text-muted flex flex-col items-center gap-3 text-[0.9375rem]">
        <p>
          Didn&apos;t receive the code?{' '}
          <button
            type="button"
            className="text-accent cursor-pointer font-medium underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            onClick={onResend}
            disabled={isResending || isVerifying}
          >
            {isResending ? 'Resending...' : 'Resend code'}
          </button>
        </p>
        <button
          type="button"
          className="cursor-pointer underline-offset-4 hover:underline"
          onClick={onGoBack}
        >
          Use a different email
        </button>
      </div>
    </>
  );
}
