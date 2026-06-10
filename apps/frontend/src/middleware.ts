import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Detects the locale, redirects unprefixed paths, and persists the choice in a
// cookie. Runs on every request that is not a static asset or API route.
export default createMiddleware(routing);

export const config = {
  // Skip Next internals and any path containing a dot (static files).
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
