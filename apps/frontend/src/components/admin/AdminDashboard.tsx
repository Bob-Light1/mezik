'use client';

import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/common/Skeleton';
import { useCurrentUser } from '@/lib/hooks/useAuth';
import {
  useIsAdmin,
  useAdminStats,
  useAdminUsers,
  useBanUser,
  useUnbanUser,
} from '@/lib/hooks/useAdmin';

/**
 * Admin console: headline platform stats plus a user table with ban controls.
 * Client-side gating mirrors the backend's ADMIN-only guard — non-admins see an
 * access-denied notice rather than the data (which the API would refuse anyway).
 */
export function AdminDashboard() {
  const t = useTranslations('admin');
  const format = useFormatter();
  const { isLoading: userLoading } = useCurrentUser();
  const isAdmin = useIsAdmin();

  const [page, setPage] = useState(1);
  const stats = useAdminStats();
  const users = useAdminUsers(page);
  const ban = useBanUser();
  const unban = useUnbanUser();

  if (userLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          <ShieldAlert className="h-5 w-5 text-error" aria-hidden />
          {t('accessDenied')}
        </p>
      </main>
    );
  }

  const s = stats.data;
  const cards = s
    ? [
        { label: t('totalUsers'), value: format.number(s.users.total) },
        { label: t('newUsers'), value: format.number(s.users.newLast30d) },
        { label: t('totalArtists'), value: format.number(s.artists.total) },
        { label: t('totalSongs'), value: format.number(s.songs.total) },
        {
          label: t('totalDonations'),
          value: format.number(s.donations.totalAmountCents / 100, {
            style: 'currency',
            currency: 'USD',
          }),
        },
      ]
    : [];

  const userRows = users.data?.data ?? [];
  const meta = users.data?.meta;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="mb-8 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>

      {/* Stat cards */}
      {stats.isLoading ? (
        <Skeleton className="mb-12 h-24 w-full" />
      ) : (
        <div className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl border border-border bg-bg-elevated p-4">
              <p className="text-xs text-text-secondary">{card.label}</p>
              <p className="mt-1 text-xl font-semibold text-text-primary">{card.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* User table */}
      <section>
        <h2 className="mb-4 text-lg font-medium text-text-primary">{t('users')}</h2>

        {users.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">{t('colUser')}</th>
                  <th className="px-4 py-3 font-medium">{t('colRole')}</th>
                  <th className="px-4 py-3 font-medium">{t('colStatus')}</th>
                  <th className="px-4 py-3 font-medium">{t('colJoined')}</th>
                  <th className="px-4 py-3 font-medium">{t('colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {userRows.map((u) => (
                  <tr key={u.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <span className="block text-text-primary">{u.username}</span>
                      <span className="block text-xs text-text-secondary">{u.email}</span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{u.role}</td>
                    <td className="px-4 py-3">
                      {u.isBanned ? (
                        <span className="text-error">{t('banned')}</span>
                      ) : (
                        <span className="text-success">{t('active')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {format.dateTime(new Date(u.createdAt), { dateStyle: 'medium' })}
                    </td>
                    <td className="px-4 py-3">
                      {u.isBanned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => unban.mutate(u.id)}
                          disabled={unban.isPending}
                        >
                          {t('unban')}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => ban.mutate(u.id)}
                          disabled={ban.isPending}
                        >
                          {t('ban')}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              {t('prev')}
            </Button>
            <span className="text-text-secondary">
              {t('pageOf', { page: meta.page, total: meta.totalPages })}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= meta.totalPages}
            >
              {t('next')}
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
