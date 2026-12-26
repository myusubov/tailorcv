import type { Request, Response, NextFunction } from 'express';
import {
  createInstallationAccessToken,
  exchangeCodeForToken,
  fetchGithubRepos,
  getGithubAuthUrl,
  getGithubInstallUrl,
  getGithubConnection,
  getGitHubUser,
  getUserInstallation,
  saveGitHubConnection,
  verifyGithubUserCanAccessInstallation,
  verifyOAuthState,
} from '../services/github.service';
import { mapGitHubConnectionToResponse } from '../mappers/github.mapper';
import type { ClerkLocals, GitHubConnectionLocals } from '../types/locals';
import type { AnalyzeGithubReposRequestBody } from '../schemas/github.schema';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { ErrorCode } from 'shared';
import { successResponse } from '../utils/response';
import { logger } from '../lib/logger';
import { createResume, markResumeFailed } from '../services/resume.service';
import { enqueueResumeGeneration } from '../services/resume-generation.service';

/**
 * Returns the GitHub authorization URL for the client to redirect to.
 * A JSON response (instead of a server-side redirect) lets the frontend
 * surface connection-precondition failures as a normal error, not a raw page.
 */
export async function initiateGithubAuth(
  req: Request,
  res: Response<any, ClerkLocals>,
  next: NextFunction,
) {
  try {
    const { clerkUserId } = res.locals;
    const authUrl = await getGithubAuthUrl(clerkUserId);
    return successResponse(res, { authUrl }, 200);
  } catch (error) {
    next(error);
  }
}

function redirectToOnboarding({
  res,
  status,
}: {
  res: Response;
  status: 'connected' | 'app_suspended' | 'error';
}) {
  res.redirect(`${env.FRONTEND_URL}/onboarding?status=${status}`);
}

/**
 * Completes GitHub's callback: consumes the single-use state, then connects the installation
 * on the user's personal account or redirects to the installation page.
 * Failures are only logged and redirected, so provider details never reach the browser.
 */
export async function handleGithubCallback(
  req: Request,
  res: Response<any, ClerkLocals>,
  next: NextFunction,
) {
  try {
    const { installation_id, state, code } = req.query;
    const { clerkUserId } = res.locals;

    if (typeof code !== 'string' || typeof state !== 'string') {
      throw new AppError('Invalid GitHub callback', ErrorCode.BAD_REQUEST, 400);
    }
    // Verify the OAuth state to prevent CSRF attacks
    await verifyOAuthState(state as string, clerkUserId);

    const userAccessToken = await exchangeCodeForToken(code);

    const user = await getGitHubUser(userAccessToken.access_token);

    const installation = await getUserInstallation(user.login);

    if (installation) {
      if (installation.suspended_at) {
        return redirectToOnboarding({ res, status: 'app_suspended' });
      }

      const installationId = String(installation.id);
      const { token, expires_at } =
        await createInstallationAccessToken(installationId);

      await saveGitHubConnection({
        userId: clerkUserId,
        installationAccessToken: token,
        installationAccessTokenExpiresAt: new Date(expires_at),
        installationId,
      });

      redirectToOnboarding({ res, status: 'connected' });
    } else if (typeof installation_id === 'string') {
      await verifyGithubUserCanAccessInstallation({
        userAccessToken: userAccessToken.access_token,
        installationId: installation_id,
      });
    } else {
      const installUrl = await getGithubInstallUrl(clerkUserId);
      res.redirect(installUrl);
    }
  } catch (error: unknown) {
    logger.error({ err: error }, 'GitHub App callback failed');
    redirectToOnboarding({ res, status: 'error' });
  }
}

/**
 * Lists every repository the saved GitHub installation can access.
 * Responds with the repositories and their `total_count`.
 */
export async function getGithubRepos(
  req: Request,
  res: Response<any, GitHubConnectionLocals>,
  next: NextFunction,
) {
  try {
    const { githubConnection } = res.locals;
    const repos = await fetchGithubRepos(
      githubConnection.installationAccessToken,
    );
    return successResponse(
      res,
      { total_count: repos.length, repositories: repos },
      200,
    );
  } catch (error) {
    next(error);
  }
}

export async function fetchGithubConnection(
  req: Request,
  res: Response<any, ClerkLocals>,
  next: NextFunction,
) {
  try {
    const { clerkUserId } = res.locals;
    const githubConnection = await getGithubConnection(clerkUserId);
    return successResponse(
      res,
      githubConnection
        ? mapGitHubConnectionToResponse({ githubConnection })
        : null,
      200,
    );
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a resume for the user from their profile, queues its generation job
 * and returns its id; a repeated idempotency key returns the same resume. The
 * selected repositories are only stored on the resume as rows; the job reads
 * them from GitHub, not here.
 */
export async function analyzeGithubRepos(
  req: Request<unknown, unknown, AnalyzeGithubReposRequestBody>,
  res: Response<unknown, GitHubConnectionLocals>,
  next: NextFunction,
) {
  try {
    const { clerkUserId } = res.locals;
    const { repos, idempotencyKey } = req.body;

    const result = await createResume({
      userId: clerkUserId,
      idempotencyKey,
      repos,
    });

    try {
      await enqueueResumeGeneration({ resumeId: result.id });
    } catch (error) {
      logger.error(
        { err: error, resumeId: result.id },
        'Failed to enqueue resume generation job',
      );
      await markResumeFailed({
        resumeId: result.id,
        failureReason: ErrorCode.SERVICE_UNAVAILABLE,
      }).catch((markError) => {
        logger.error(
          { err: markError, resumeId: result.id },
          'Could not mark resume as failed after enqueue failure',
        );
      });
    }

    return successResponse(res, result, 200);
  } catch (error) {
    next(error);
  }
}
