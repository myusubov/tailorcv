import Image from 'next/image';

interface AuthArtworkProps {
  sizes: string;
  className?: string;
}

/** Fills its nearest positioned ancestor with the decorative artwork of the auth and onboarding cards. */
export function AuthArtwork({ sizes, className = '' }: AuthArtworkProps) {
  return (
    <Image
      src="/images/auth/auth-artwork.webp"
      alt=""
      fill
      loading="eager"
      sizes={sizes}
      className={`object-cover dark:brightness-80 ${className}`}
    />
  );
}
