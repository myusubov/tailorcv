import { Checkbox, Link } from '@heroui/react';
import { Controller, type Control } from 'react-hook-form';

import { ROUTES } from '@/lib/config/constants';
import type { RegisterFormValues } from '@/lib/schemas/auth';

interface RegisterTermsFieldProps {
  control: Control<RegisterFormValues>;
}

/** Renders the terms checkbox, with its two links reachable separately from the checkbox. */
export function RegisterTermsField({ control }: RegisterTermsFieldProps) {
  return (
    <Controller
      name="terms"
      control={control}
      render={({ field: { value, onChange, ...field }, fieldState }) => (
        <div className="flex flex-col gap-1">
          <Checkbox
            className="flex items-start"
            isSelected={value}
            onChange={onChange}
            isInvalid={!!fieldState.error}
            {...field}
          >
            <Checkbox.Content>
              <Checkbox.Control className="size-5">
                <Checkbox.Indicator />
              </Checkbox.Control>
              <span className="text-muted text-[0.9375rem] leading-snug">
                I agree to the{' '}
                {/* Both open in a new tab so a half-filled form isn't lost. */}
                <Link
                  href={ROUTES.TERMS}
                  target="_blank"
                  className="text-accent hover:text-accent/80 text-[0.9375rem] font-medium"
                >
                  Terms
                </Link>{' '}
                and{' '}
                <Link
                  href={ROUTES.PRIVACY}
                  target="_blank"
                  className="text-accent hover:text-accent/80 text-[0.9375rem] font-medium"
                >
                  Privacy Policy
                </Link>
              </span>
            </Checkbox.Content>
          </Checkbox>
          {fieldState.error ? (
            <span className="text-danger text-xs">
              {fieldState.error.message}
            </span>
          ) : null}
        </div>
      )}
    />
  );
}
