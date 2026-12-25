'use client';

import { AuthCard } from '@/app/components/auth/auth-card';
import { VerificationView, LoginFormView } from '@/app/components/auth/login';
import { useLoginFlow } from '@/app/components/auth/login/use-login-flow';

export default function LoginPage() {
  const {
    control,
    isSubmitting,
    googleLoading,
    appleLoading,
    authNotice,
    verifying,
    code,
    isVerifying,
    resending,
    isClientReady,
    setCode,
    handleSubmit,
    handleGoogleSignIn,
    handleAppleSignIn,
    handleResend,
    handleVerification,
    handleBackToLogin,
  } = useLoginFlow();

  // One card for both steps, so moving to the code step does not replay its entrance.
  return (
    <div data-auth-ready={isClientReady ? 'true' : 'false'}>
      <AuthCard
        title={verifying ? 'Verify your identity' : 'Sign in to TailorCV'}
        description={
          verifying ? 'Enter the 6-digit code we sent to your email' : undefined
        }
      >
        {verifying ? (
          <VerificationView
            code={code}
            onCodeChange={setCode}
            onSubmit={handleVerification}
            isVerifying={isVerifying}
            isResending={resending}
            onResend={handleResend}
            onBack={handleBackToLogin}
          />
        ) : (
          <LoginFormView
            control={control}
            isSubmitting={isSubmitting}
            googleLoading={googleLoading}
            appleLoading={appleLoading}
            authNotice={authNotice}
            onSubmit={handleSubmit}
            onGoogleSignIn={handleGoogleSignIn}
            onAppleSignIn={handleAppleSignIn}
          />
        )}
      </AuthCard>
    </div>
  );
}
