import { Icon } from '@iconify/react';

interface GithubIconProps {
  className?: string;
  size?: number;
}

/** Renders the GitHub logo, hidden from screen readers. */
export function GithubIcon({ className, size }: GithubIconProps) {
  return (
    <Icon
      icon="mdi:github"
      className={className}
      width={size}
      height={size}
      aria-hidden="true"
    />
  );
}
