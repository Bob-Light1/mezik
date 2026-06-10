'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from '@/components/ui/button';
import { useAuthStore } from '@/lib/stores/auth.store';
import { UserMenu } from '@/components/layout/UserMenu';
import { MobileNav } from '@/components/layout/MobileNav';
import { NAV_ITEMS } from '@/components/layout/nav-items';

/**
 * Top navigation bar. Reads auth state from the store to swap between the login
 * CTA and the authenticated controls, and highlights the active route using the
 * locale-aware pathname.
 */
export function Navbar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg-primary/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-6 sm:gap-8">
        <MobileNav />

        <Link href="/" className="font-[var(--font-display)] text-xl font-semibold text-text-primary">
          mezik
        </Link>

        <ul className="hidden items-center gap-6 sm:flex">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'text-sm transition-colors hover:text-text-primary',
                    active ? 'text-accent-gold' : 'text-text-secondary',
                  )}
                >
                  {t(item.key)}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto">
          {isAuthenticated ? (
            <UserMenu />
          ) : (
            <Link href="/login" className={buttonVariants({ size: 'sm', variant: 'primary' })}>
              {t('login')}
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
