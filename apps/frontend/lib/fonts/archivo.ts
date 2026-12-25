import { Archivo } from 'next/font/google';

// In a file of its own because Next preloads every font a route's modules declare, used or not.
export const archivo = Archivo({
  subsets: ['latin'],
  // Headlines set their own width with font-stretch, which needs this axis.
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});
