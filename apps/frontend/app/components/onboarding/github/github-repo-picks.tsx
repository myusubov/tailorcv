'use client';

import { Button } from '@heroui/react';
import { Icon } from '@iconify/react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import type { GitHubRepo } from 'shared';

import { AuthArtwork } from '@/app/components/auth/auth-artwork';
import { RESUME_LINE_COLORS } from '@/lib/constants/github';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface GitHubRepoPicksProps {
  picks: GitHubRepo[];
  maxPicks: number;
  onRemove: (repoId: number) => void;
}

/** Renders the picked repositories filling the slots of a resume sheet, over the auth artwork. */
export function GitHubRepoPicksSheet({
  picks,
  maxPicks,
  onRemove,
}: GitHubRepoPicksProps) {
  const allSlots = Array.from({ length: maxPicks }, (_, slot) => slot);
  const emptySlots = allSlots.slice(picks.length);

  return (
    <div className="relative hidden flex-1 items-center justify-center overflow-hidden p-8 md:flex">
      <AuthArtwork sizes="410px" />

      {/* `light` keeps the sheet and its buttons paper-colored in dark mode. */}
      <section
        aria-label="Your picks"
        className="light bg-landing-sheet text-landing-ink relative w-full max-w-84 rounded-xl p-5 shadow-xl"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="auth-display text-xl leading-none">Your resume</h2>
          <p className="text-landing-ink-muted text-xs tabular-nums">
            {picks.length} of {maxPicks}
          </p>
        </div>

        <MotionConfig
          reducedMotion="user"
          transition={{ duration: 0.35, ease: EASE_OUT }}
        >
          <ul className="mt-4 flex flex-col gap-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {picks.map((repo, index) => (
                <motion.li
                  key={repo.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="flex h-16 items-center gap-3"
                >
                  <motion.span
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    className="h-12 w-0.75 shrink-0 origin-top rounded-full"
                    style={{
                      backgroundColor:
                        RESUME_LINE_COLORS[index % RESUME_LINE_COLORS.length],
                    }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <p className="truncate text-sm leading-snug font-semibold">
                      {repo.name}
                    </p>
                    <PlaceholderLine className="w-full" delay={0.12} />
                    <PlaceholderLine className="w-2/3" delay={0.2} />
                  </div>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    onPress={() => onRemove(repo.id)}
                    aria-label={`Remove ${repo.name}`}
                    className="text-landing-ink-muted"
                  >
                    <Icon icon="lucide:x" className="size-4" />
                  </Button>
                </motion.li>
              ))}
            </AnimatePresence>

            {emptySlots.map((slot) => (
              <li
                key={`empty-${slot}`}
                className="border-landing-rule text-landing-ink-muted flex h-16 items-center justify-center rounded-lg border-2 border-dashed text-sm"
              >
                {slot === 0 ? 'Pick a repository' : 'Optional'}
              </li>
            ))}
          </ul>
        </MotionConfig>
      </section>
    </div>
  );
}

/** Renders the picked repositories as removable chips, for screens too narrow for the sheet. */
export function GitHubRepoPickChips({
  picks,
  maxPicks,
  onRemove,
}: GitHubRepoPicksProps) {
  if (picks.length === 0) return null;

  return (
    <section aria-label="Your picks" className="flex flex-col gap-2 md:hidden">
      <p className="text-muted text-xs tabular-nums">
        {picks.length} of {maxPicks} picked
      </p>
      <ul className="flex flex-wrap gap-2">
        {picks.map((repo) => (
          <li key={repo.id} className="max-w-full">
            <Button
              size="sm"
              variant="secondary"
              onPress={() => onRemove(repo.id)}
              aria-label={`Remove ${repo.name}`}
              className="max-w-full"
            >
              <span className="truncate">{repo.name}</span>
              <Icon icon="lucide:x" className="size-3.5 shrink-0" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PlaceholderLine({
  className,
  delay,
}: {
  className: string;
  delay: number;
}) {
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
