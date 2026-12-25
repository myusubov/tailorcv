import type { ComponentProps } from 'react';
import { Button, InputGroup } from '@heroui/react';
import { Icon } from '@iconify/react';

interface PasswordInputProps extends Omit<
  ComponentProps<typeof InputGroup.Input>,
  'type' | 'className' | 'spellCheck'
> {
  isVisible: boolean;
  onToggleVisibility: () => void;
  /** What the button shows or hides, for its accessible name. */
  toggleTarget?: string;
}

/** Renders a password input with a show or hide button inside it. Place it in a `TextField`. */
export function PasswordInput({
  isVisible,
  onToggleVisibility,
  toggleTarget = 'password',
  ...inputProps
}: PasswordInputProps) {
  return (
    <InputGroup fullWidth className="h-11">
      <InputGroup.Input
        {...inputProps}
        type={isVisible ? 'text' : 'password'}
        // As plain text, a spellchecked password can be sent to the browser's cloud spellchecker.
        spellCheck={false}
        className="min-w-0 text-base"
      />
      <InputGroup.Suffix className="border-0 p-0">
        <Button
          type="button"
          isIconOnly
          variant="ghost"
          aria-label={`${isVisible ? 'Hide' : 'Show'} ${toggleTarget}`}
          className="text-muted rounded-field h-full w-11"
          onPress={onToggleVisibility}
        >
          <Icon
            icon={isVisible ? 'lucide:eye-off' : 'lucide:eye'}
            className="size-4.5"
          />
        </Button>
      </InputGroup.Suffix>
    </InputGroup>
  );
}
