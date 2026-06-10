import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/**
 * Locale-aware navigation primitives. Use these instead of the bare `next/link`
 * and `next/navigation` exports so the active locale prefix is preserved on
 * every client-side transition.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
