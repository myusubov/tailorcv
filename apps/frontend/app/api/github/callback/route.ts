import { NextResponse, type NextRequest } from 'next/server';

import { AuthRequiredError, backendFetch } from '@/lib/api/backend';
import { ROUTES } from '@/lib/config/constants';

/**
 * Forwards GitHub's callback to the backend with the user's token and passes on its redirect.
 * GitHub returns here because the session cookie is not sent to the backend's domain.
 */
export async function GET(request: NextRequest) {
  try {
    const response = await backendFetch(
      `auth/github/callback${request.nextUrl.search}`,
      { redirect: 'manual', signal: AbortSignal.timeout(15_000) },
    );

    const location = response.headers.get('location');
    if (location) return NextResponse.redirect(location);
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return NextResponse.redirect(
        new URL(`${ROUTES.LOGIN}?auth_reason=session_expired`, request.url),
      );
    }
  }

  return NextResponse.redirect(
    new URL(`${ROUTES.ONBOARDING}?status=error`, request.url),
  );
}
