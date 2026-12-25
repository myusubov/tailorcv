'use client';

import { motion } from 'framer-motion';

import { EASE_OUT } from '@/lib/constants/motion';

interface PlaceholderLineProps {
  className: string;
  delay: number;
}

/** Draws a grey bar standing in for a line of resume text. */
export function PlaceholderLine({ className, delay }: PlaceholderLineProps) {
  return (
    <motion.span
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.45, ease: EASE_OUT, delay }}
      className={`bg-landing-rule h-1.5 origin-left rounded-full ${className}`}
    />
  );
}
