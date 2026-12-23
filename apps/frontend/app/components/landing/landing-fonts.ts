import { Archivo, JetBrains_Mono } from 'next/font/google';

// The width axis is what lets headlines use expanded Archivo; scoped to the landing page.
export const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});
