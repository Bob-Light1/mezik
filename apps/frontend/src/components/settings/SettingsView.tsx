'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuthStore } from '@/lib/stores/auth.store';
import { useCurrentUser } from '@/lib/hooks/useAuth';
import { useUpdateProfile, useDeleteAccount } from '@/lib/hooks/useProfile';
import { TwoFASection } from '@/components/settings/TwoFASection';

/**
 * Account settings: profile (display name, locale, avatar), two-factor security,
 * and an irreversible account-deletion danger zone. Gated behind authentication.
 */
export function SettingsView() {
  const t = useTranslations('settings');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: user, isLoading } = useCurrentUser();
  const updateProfile = useUpdateProfile();
  const deleteAccount = useDeleteAccount();

  const [displayName, setDisplayName] = useState('');
  const [locale, setLocale] = useState('en');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Seed the form once the user loads.
  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName ?? '');
      setLocale(user.locale ?? 'en');
      setAvatarUrl(user.avatarUrl ?? '');
    }
  }, [user]);

  if (!isAuthenticated) {
    return (
      <main className="mx-auto w-full max-w-2xl px-6 py-10">
        <p className="text-sm text-text-secondary">
          {t('signInPrompt')}{' '}
          <Link href="/login" className="text-accent-gold hover:underline">
            {t('signIn')}
          </Link>
        </p>
      </main>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      displayName: displayName.trim() || undefined,
      locale,
      avatarUrl: avatarUrl.trim() || undefined,
    });
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="mb-8 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>

      {isLoading || !user ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="flex flex-col gap-12">
          {/* Profile */}
          <section>
            <h2 className="mb-4 text-lg font-medium text-text-primary">{t('profile')}</h2>
            <form onSubmit={handleSave} className="flex flex-col gap-5">
              <label className="flex flex-col gap-2">
                <span className="text-sm text-text-secondary">{t('email')}</span>
                <Input value={user.email} disabled />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-sm text-text-secondary">{t('displayName')}</span>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  minLength={2}
                  maxLength={50}
                  placeholder={user.username}
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-sm text-text-secondary">{t('language')}</span>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
                  className="h-11 rounded-lg border border-border bg-bg-secondary px-4 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                >
                  {routing.locales.map((code) => (
                    <option key={code} value={code}>
                      {code.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-sm text-text-secondary">{t('avatarUrl')}</span>
                <Input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://…"
                />
              </label>

              <div className="flex items-center gap-3">
                <Button type="submit" disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? t('saving') : t('save')}
                </Button>
                {updateProfile.isSuccess && (
                  <span className="text-sm text-success">{t('saved')}</span>
                )}
                {updateProfile.isError && (
                  <span className="text-sm text-error" role="alert">
                    {t('saveError')}
                  </span>
                )}
              </div>
            </form>
          </section>

          {/* Security */}
          <section>
            <h2 className="mb-4 text-lg font-medium text-text-primary">{t('security')}</h2>
            <TwoFASection enabled={user.isTwoFAEnabled} />
          </section>

          {/* Danger zone */}
          <section>
            <h2 className="mb-4 text-lg font-medium text-error">{t('dangerZone')}</h2>
            <p className="mb-4 text-sm text-text-secondary">{t('deleteWarning')}</p>
            {!confirmDelete ? (
              <Button type="button" variant="outline" onClick={() => setConfirmDelete(true)}>
                {t('deleteAccount')}
              </Button>
            ) : (
              <div className="flex flex-col gap-3 rounded-xl border border-error/40 p-4">
                <p className="text-sm text-text-primary">{t('deleteConfirm')}</p>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    onClick={() => deleteAccount.mutate()}
                    disabled={deleteAccount.isPending}
                    className="bg-error text-bg-primary hover:bg-error/90"
                  >
                    {deleteAccount.isPending ? t('deleting') : t('confirmDelete')}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>
                    {t('cancel')}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
