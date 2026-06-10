'use client';

import { useState } from 'react';
import { ListMusic, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuthStore } from '@/lib/stores/auth.store';
import {
  usePlaylists,
  useCreatePlaylist,
  useDeletePlaylist,
} from '@/lib/hooks/usePlaylists';

/**
 * The current user's playlists: a create form plus the existing list. Gated
 * behind authentication — anonymous visitors get a sign-in prompt instead.
 */
export function PlaylistsView() {
  const t = useTranslations('playlists');
  const tCommon = useTranslations('common');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data, isLoading, isError } = usePlaylists();
  const create = useCreatePlaylist();
  const remove = useDeletePlaylist();
  const [name, setName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    create.mutate({ name: trimmed }, { onSuccess: () => setName('') });
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-8 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>

      {!isAuthenticated ? (
        <p className="text-sm text-text-secondary">
          {t('signInPrompt')}{' '}
          <Link href="/login" className="text-accent-gold hover:underline">
            {t('signIn')}
          </Link>
        </p>
      ) : (
        <>
          <form onSubmit={handleCreate} className="mb-8 flex gap-3">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
              aria-label={t('namePlaceholder')}
              maxLength={100}
            />
            <Button type="submit" disabled={create.isPending || name.trim().length === 0}>
              {create.isPending ? tCommon('loading') : t('create')}
            </Button>
          </form>

          {isError && (
            <p className="text-sm text-error" role="alert">
              {tCommon('error')}
            </p>
          )}

          {isLoading && (
            <ul className="flex flex-col gap-2" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <li key={i}>
                  <Skeleton className="h-16 w-full" />
                </li>
              ))}
            </ul>
          )}

          {!isLoading && !isError && (data?.length ?? 0) === 0 && (
            <p className="text-sm text-text-secondary">{t('empty')}</p>
          )}

          {!isLoading && data && data.length > 0 && (
            <ul className="flex flex-col gap-2">
              {data.map((playlist) => (
                <li
                  key={playlist.id}
                  className="flex items-center gap-4 rounded-xl border border-border bg-bg-elevated p-4"
                >
                  <ListMusic className="h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
                  <Link href={`/playlists/${playlist.id}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-text-primary">
                      {playlist.name}
                    </span>
                    <span className="block text-xs text-text-secondary">
                      {t('songCount', { count: playlist._count.songs })}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove.mutate(playlist.id)}
                    disabled={remove.isPending}
                    aria-label={t('delete')}
                    className="shrink-0 rounded-lg p-2 text-text-secondary transition-colors hover:bg-bg-secondary hover:text-error disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
