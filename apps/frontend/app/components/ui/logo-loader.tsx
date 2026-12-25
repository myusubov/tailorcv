import { DrawingLogo } from '@/app/components/ui/drawing-logo';

/**
 * Fills the viewport with the logo mark drawing itself above a label, for short waits before a page.
 * Animated in CSS so it runs before hydration, and hidden at first so fast loads don't flash.
 */
export function LogoLoader({ label }: { label: string }) {
  return (
    <div className="logo-loader flex h-svh flex-col items-center justify-center gap-5 px-6">
      <DrawingLogo className="size-16" />

      <p role="status" className="text-muted text-center text-sm">
        {label}
      </p>
    </div>
  );
}
