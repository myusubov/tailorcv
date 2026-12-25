'use client';

import { motion } from 'framer-motion';

interface FloatingOrbProps {
  className: string;
  delay?: number;
}

/** Renders a blurred color orb that drifts behind the page. */
export function FloatingOrb({ className, delay = 0 }: FloatingOrbProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{
        opacity: [0.4, 0.8, 0.4],
        scale: [1, 1.2, 1],
        x: [0, 30, 0],
        y: [0, -30, 0],
      }}
      transition={{
        type: 'tween',
        duration: 10,
        repeat: 9999,
        repeatType: 'reverse',
        delay,
        ease: 'easeInOut',
      }}
      className={`absolute rounded-full blur-3xl ${className}`}
    />
  );
}
