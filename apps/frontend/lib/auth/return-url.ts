import { config } from '@/lib/config';
import { ROUTES } from '@/lib/config/constants';

/** The query param Clerk's `auth.protect()` adds when it sends a visitor to login. */
const RETURN_URL_QUERY_PARAM = 'redirect_url';

/**
 * Returns the path to open after sign-in: the page the visitor came from, taken from
 * the current address, or the default page. Browser only.
 */
export function getReturnUrl(): string {
  const { protocol, host, origin, search } = window.location;
  const requested = new URLSearchParams(search).get(RETURN_URL_QUERY_PARAM);

  if (!requested || !URL.canParse(requested, origin)) {
    return config.auth.afterSignInUrl;
  }

  const url = new URL(requested, origin);

  // Anyone can write this param. A path starting with `//` also leads to another site.
  // Not `url.origin`: a `blob:` URL reports the origin of the URL inside it.
  const isOwnPage = url.protocol === protocol && url.host === host;
  if (!isOwnPage || url.pathname.startsWith('//')) {
    return config.auth.afterSignInUrl;
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

/** Adds the return page in the current address, if there is one, to a path. Browser only. */
export function keepReturnUrl(path: string): string {
  const { origin, search } = window.location;
  if (!new URLSearchParams(search).has(RETURN_URL_QUERY_PARAM)) return path;

  const url = new URL(path, origin);
  url.searchParams.set(RETURN_URL_QUERY_PARAM, getReturnUrl());

  return `${url.pathname}${url.search}`;
}

/** Builds the absolute SSO callback URL for login, carrying the return page through the provider. */
export function buildSSOCallbackUrl(): string {
  const url = new URL(ROUTES.SSO_CALLBACK, window.location.origin);
  url.searchParams.set(RETURN_URL_QUERY_PARAM, getReturnUrl());
  // Clerk's `HandleSSOCallback` reads this. Without it, an old unfinished sign-up
  // in the browser sends a cancelled login to the sign-up page.
  url.searchParams.set('intent', 'signIn');

  return url.href;
}

/** Returns whether the current SSO callback was started from login. Browser only. */
export function isLoginSSOCallback(): boolean {
  return new URLSearchParams(window.location.search).get('intent') === 'signIn';
}
