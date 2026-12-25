import { useState } from 'react';
import {
  Description,
  FieldError,
  Input,
  Label,
  TextField,
} from '@heroui/react';
import { Controller, type Control } from 'react-hook-form';

import type { RegisterFormValues } from '@/lib/schemas/auth';

import { PasswordInput } from '../password-input';

interface RegisterFieldsProps {
  control: Control<RegisterFormValues>;
}

/** Renders the email and password fields bound to the registration form. */
export function RegisterFields({ control }: RegisterFieldsProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <>
      <Controller
        name="email"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            isRequired
            className="w-full gap-1.5"
            isInvalid={!!fieldState.error}
          >
            <Label className="text-[0.9375rem] after:content-none">Email</Label>
            <Input
              {...field}
              type="email"
              autoComplete="email"
              spellCheck={false}
              className="h-11 text-base"
            />
            {fieldState.error ? (
              <FieldError>{fieldState.error.message}</FieldError>
            ) : null}
          </TextField>
        )}
      />

      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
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
              autoComplete="new-password"
              isVisible={isPasswordVisible}
              onToggleVisibility={() => setIsPasswordVisible((prev) => !prev)}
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
    </>
  );
}
