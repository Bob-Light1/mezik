'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Settings, Shield, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { MediaImage } from '@/components/common/MediaImage';
import { useCurrentUser, useLogout } from '@/lib/hooks/useAuth';
import { useIsAdmin } from '@/lib/hooks/useAdmin';

/**
 * Authenticated-user dropdown: surfaces the account label, links to Settings and
 * (for admins only) the Admin console, and the logout action. Closes on outside
 * click or Escape; the trigger and panel are wired together for screen readers.
 */
export function UserMenu() {
  const t = useTranslations('nav');
  const { data: user } = useCurrentUser();
  const isAdmin = useIsAdmin();
  const logout = useLogout();

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const label = user?.displayName || user?.username || t('account');

  const itemClass =
    'flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary transition-colors hover:bg-bg-secondary';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('account')}
        className="flex h-9 items-center gap-2 rounded-lg px-2 text-sm text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
      >
        <MediaImage
          src={user?.avatarUrl}
          alt={label}
          sizes="28px"
          className="relative h-7 w-7 rounded-full bg-bg-secondary"
          fallback={<User className="h-4 w-4" aria-hidden />}
        />
        <span className="hidden max-w-[10rem] truncate sm:block">{label}</span>
        <ChevronDown
          className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-bg-elevated py-1 shadow-lg"
        >
          <Link href="/settings" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
            <Settings className="h-4 w-4 text-text-secondary" aria-hidden />
            {t('settings')}
          </Link>

          {isAdmin && (
            <Link href="/admin" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              <Shield className="h-4 w-4 text-text-secondary" aria-hidden />
              {t('admin')}
            </Link>
          )}

          <div className="my-1 h-px bg-border" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              logout.mutate();
            }}
            disabled={logout.isPending}
            className={cn(itemClass, 'w-full text-left disabled:opacity-50')}
          >
            <LogOut className="h-4 w-4 text-text-secondary" aria-hidden />
            {t('logout')}
          </button>
        </div>
      )}
    </div>
  );
}
