import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ClerkProvider } from '@clerk/nextjs';
import { Archivo, Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from './providers/theme-provider';
import { QueryProvider } from './providers/query-provider';
import { Toaster } from 'sonner';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Toast } from '@heroui/react';
import { OfflineBanner } from './components/ui/offline-banner';
import { config, SITE_URL } from '@/lib/config';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const archivo = Archivo({
  subsets: ['latin'],
  // Headlines set their own width with font-stretch, which needs this axis.
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'TailorCV', template: '%s | TailorCV' },
  description: 'TailorCV writes your resume from your GitHub repositories.',
  // Previews are on public addresses, so they have to ask to stay out of search.
  robots: config.isPreview ? { index: false, follow: false } : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${archivo.variable} antialiased`}
        suppressHydrationWarning
      >
        {/* ClerkProvider must be inside <body> in Clerk v7 for Next.js cache/PPR support */}
        <ClerkProvider
          afterSignOutUrl="/login"
          signInUrl="/login"
          signUpUrl="/register"
        >
          <NuqsAdapter>
            <ThemeProvider>
              <QueryProvider>
                <Toast.Provider placement="bottom end" />
                <OfflineBanner />
                <Suspense
                  fallback={
                    <div className="flex min-h-screen items-center justify-center">
                      Loading...
                    </div>
                  }
                >
                  {children}
                </Suspense>
                <Toaster richColors closeButton position="bottom-right" />
              </QueryProvider>
            </ThemeProvider>
          </NuqsAdapter>
        </ClerkProvider>
      </body>
    </html>
  );
}
