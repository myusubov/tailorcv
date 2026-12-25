import { InputOTP } from '@heroui/react';

interface AuthCodeInputProps {
  label: string;
  value: string;
  onChange: (code: string) => void;
}

/** Renders the 6-digit code boxes as two groups of three that fill the card's width. */
export function AuthCodeInput({ label, value, onChange }: AuthCodeInputProps) {
  return (
    <InputOTP
      aria-label={label}
      maxLength={6}
      value={value}
      onChange={onChange}
      pattern="^[0-9]*$"
      inputMode="numeric"
      className="sm:gap-3.5"
    >
      <InputOTP.Group className="flex-1 sm:gap-3">
        <InputOTP.Slot index={0} className="aspect-square h-auto" />
        <InputOTP.Slot index={1} className="aspect-square h-auto" />
        <InputOTP.Slot index={2} className="aspect-square h-auto" />
      </InputOTP.Group>
      <InputOTP.Separator className="bg-muted" />
      <InputOTP.Group className="flex-1 sm:gap-3">
        <InputOTP.Slot index={3} className="aspect-square h-auto" />
        <InputOTP.Slot index={4} className="aspect-square h-auto" />
        <InputOTP.Slot index={5} className="aspect-square h-auto" />
      </InputOTP.Group>
    </InputOTP>
  );
}
