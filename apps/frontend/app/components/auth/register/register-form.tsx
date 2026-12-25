import { AuthCard } from '@/app/components/auth/auth-card';
import { RegistrationVerificationView } from '@/app/components/auth/registration-verification-view';

import { RegisterFormView } from './register-form-view';
import { useRegisterFlow } from './use-register-flow';

export default function RegisterForm() {
  const registerFlow = useRegisterFlow();

  // One card for both steps, so moving to the code step does not replay its entrance.
  return (
    <AuthCard
      title={
        registerFlow.mode === 'verification'
          ? 'Check your email'
          : 'Create account'
      }
    >
      {registerFlow.mode === 'verification' ? (
        <RegistrationVerificationView {...registerFlow.verificationViewProps} />
      ) : (
        <RegisterFormView {...registerFlow.formViewProps} />
      )}
    </AuthCard>
  );
}
