'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button, Spinner } from '@heroui/react';
import { Icon } from '@iconify/react';

import { LOGOS, ROUTES } from '@/lib/config/constants';

import { GitHubResumePreview } from './github-resume-preview';

interface GitHubConnectViewProps {
  isConnecting: boolean;
  onConnect: () => void;
}

/** Renders the first onboarding screen: the GitHub connect button beside a sample result. */
export function GitHubConnectView({
  isConnecting,
  onConnect,
}: GitHubConnectViewProps) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:px-6 md:py-10">
      <div className="auth-card border-border bg-surface flex w-full max-w-md flex-col-reverse overflow-hidden rounded-2xl border md:min-h-142 md:max-w-230 md:flex-row">
        <div className="flex min-w-0 flex-col justify-center gap-6 px-5.5 pt-7 pb-7.5 md:flex-1 md:p-10">
          <div className="bg-landing-action flex size-12 items-center justify-center self-center rounded-xl">
            <Image
              src={LOGOS.TAILORCV_INVERSE}
              alt="TailorCV"
              width={28}
              height={28}
              unoptimized
            />
          </div>

          <div className="flex flex-col gap-2.5 text-center">
            <h1 className="auth-display text-foreground text-[2rem] leading-[1.05] text-balance">
              Turn your code into a resume
            </h1>
            <p className="text-muted text-[0.9375rem] text-balance">
              Connect GitHub and pick up to three repositories. TailorCV writes
              your first resume from what’s in them.
            </p>
          </div>

          <Button
            fullWidth
            isDisabled={isConnecting}
            onPress={onConnect}
            className="rounded-field h-11.5 text-base font-semibold"
          >
            {isConnecting ? (
              <>
                <Spinner color="current" size="sm" />
                Connecting...
              </>
            ) : (
              <>
                <Icon icon="mdi:github" className="size-5" />
                Connect GitHub
              </>
            )}
          </Button>

          <p className="text-muted text-center text-sm text-balance">
            TailorCV only reads your code and never changes it.{' '}
            <Link
              href={ROUTES.PRIVACY}
              target="_blank"
              className="text-foreground font-medium underline-offset-4 hover:underline"
            >
              See what it reads
            </Link>
          </p>
        </div>

        <GitHubResumePreview />
      </div>
    </div>
  );
}
