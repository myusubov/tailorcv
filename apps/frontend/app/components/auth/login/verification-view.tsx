import { Button, Spinner } from '@heroui/react';

import { AuthCodeInput } from '../auth-code-input';

interface VerificationViewProps {
  code: string;
  onCodeChange: (code: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isVerifying: boolean;
  isResending: boolean;
  onResend: () => void;
  onBack: () => void;
}

/** Renders the login email-code form that sits inside `AuthCard`. */
export function VerificationView({
  code,
  onCodeChange,
  onSubmit,
  isVerifying,
  isResending,
  onResend,
  onBack,
}: VerificationViewProps) {
  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <AuthCodeInput
          label="Verification code"
          value={code}
          onChange={onCodeChange}
        />

        <Button
          type="submit"
          fullWidth
          isDisabled={code.length !== 6 || isVerifying}
          className="rounded-field h-11.5 text-base font-semibold"
        >
          {isVerifying ? (
            <>
              <Spinner color="current" size="sm" />
              Verifying...
            </>
          ) : (
            'Complete sign in'
          )}
        </Button>
      </form>

      <div className="text-muted flex flex-col items-center gap-3 text-[0.9375rem]">
        <p>
          Didn&apos;t receive the code?{' '}
          <button
            type="button"
            className="text-accent cursor-pointer font-medium underline-offset-4 hover:underline disabled:opacity-50"
            onClick={onResend}
            disabled={isResending}
          >
            {isResending ? 'Resending...' : 'Resend code'}
          </button>
        </p>
        <button
          type="button"
          className="cursor-pointer underline-offset-4 hover:underline"
          onClick={onBack}
        >
          Back to sign in
        </button>
      </div>
    </>
  );
}
