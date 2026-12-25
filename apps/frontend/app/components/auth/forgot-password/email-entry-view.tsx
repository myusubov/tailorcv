'use client';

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
import { Control, Controller } from 'react-hook-form';

import { ROUTES } from '@/lib/config/constants';
import { ForgotPasswordFormValues } from '@/lib/schemas/auth';

interface EmailEntryViewProps {
  control: Control<ForgotPasswordFormValues>;
  isSubmitting: boolean;
  onSubmit: () => void;
}

/** Renders the forgot-password email form that sits inside `AuthCard`. */
export function EmailEntryView({
  control,
  isSubmitting,
  onSubmit,
}: EmailEntryViewProps) {
  return (
    <>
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
              Sending Code...
            </>
          ) : (
            'Send Reset Code'
          )}
        </Button>
      </Form>

      <p className="text-muted text-center text-[0.9375rem]">
        Remember your password?{' '}
        <NextLink
          href={ROUTES.LOGIN}
          className="text-foreground font-semibold underline-offset-4 hover:underline"
        >
          Sign in
        </NextLink>
      </p>
    </>
  );
}
