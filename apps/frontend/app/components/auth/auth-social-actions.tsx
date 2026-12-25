import { Button, Spinner } from '@heroui/react';
import { Icon } from '@iconify/react';

interface AuthSocialActionsProps {
  loadingVerb: 'Signing in' | 'Signing up';
  googleLoading: boolean;
  appleLoading: boolean;
  isDisabled: boolean;
  onGoogle: () => void;
  onApple: () => void;
}

/** Renders the Google and Apple buttons side by side, with the "or" line that leads to the form. */
export function AuthSocialActions({
  loadingVerb,
  googleLoading,
  appleLoading,
  isDisabled,
  onGoogle,
  onApple,
}: AuthSocialActionsProps) {
  return (
    <>
      <div className="flex gap-2.5">
        <Button
          type="button"
          variant="outline"
          isDisabled={isDisabled}
          aria-label={
            googleLoading
              ? `${loadingVerb} with Google`
              : 'Continue with Google'
          }
          className="rounded-field h-11 flex-1 text-[0.9375rem] dark:[--button-bg:var(--surface-secondary)]"
          onPress={onGoogle}
        >
          {googleLoading ? (
            <Spinner color="current" size="sm" />
          ) : (
            <Icon icon="logos:google-icon" className="size-4.25" />
          )}
          Google
        </Button>
        <Button
          type="button"
          variant="outline"
          isDisabled={isDisabled}
          aria-label={
            appleLoading ? `${loadingVerb} with Apple` : 'Continue with Apple'
          }
          className="rounded-field h-11 flex-1 text-[0.9375rem] dark:[--button-bg:var(--surface-secondary)]"
          onPress={onApple}
        >
          {appleLoading ? (
            <Spinner color="current" size="sm" />
          ) : (
            <Icon icon="logos:apple" className="size-4.25 fill-current" />
          )}
          Apple
        </Button>
      </div>

      <div className="text-muted flex items-center gap-3.5 text-sm">
        <span aria-hidden="true" className="bg-border h-px flex-1" />
        or
        <span aria-hidden="true" className="bg-border h-px flex-1" />
      </div>
    </>
  );
}
