'use client';

import { AuthCard } from '@/app/components/auth/auth-card';
import {
  ForgotPasswordEmailEntry,
  ForgotPasswordReset,
} from '@/app/components/auth/forgot-password';
import {
  useForgotPasswordFlow,
  type ResetStep,
} from '@/app/components/auth/forgot-password/use-forgot-password-flow';

const TITLE_BY_STEP: Record<ResetStep, string> = {
  email: 'Forgot your password?',
  'verify-code': 'Check your email',
  'set-password': 'Set a new password',
};

export default function ForgotPasswordPage() {
  const {
    step,
    email,
    emailPrefill,
    code,
    isResending,
    isVerifyingCode,
    remainingSeconds,
    handleBack,
    handleEmailSubmit,
    handleResend,
    handleSetPassword,
    handleVerifyCode,
    setCode,
  } = useForgotPasswordFlow();

  // One card for every step, so moving between steps does not replay its entrance.
  return (
    <AuthCard
      title={TITLE_BY_STEP[step]}
      description={
        step === 'email'
          ? "Enter your email and we'll send you a reset code"
          : undefined
      }
    >
      {step === 'email' ? (
        <ForgotPasswordEmailEntry
          onSubmit={handleEmailSubmit}
          email={emailPrefill}
        />
      ) : (
        <ForgotPasswordReset
          email={email}
          step={step}
          code={code}
          onCodeChange={setCode}
          onVerifyCode={handleVerifyCode}
          onSetPassword={handleSetPassword}
          onResend={handleResend}
          onBack={handleBack}
          isResending={isResending}
          isVerifyingCode={isVerifyingCode}
          remainingSeconds={remainingSeconds}
        />
      )}
    </AuthCard>
  );
}
