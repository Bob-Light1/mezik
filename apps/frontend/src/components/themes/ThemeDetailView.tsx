'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useTheme, useThemeSongs } from '@/lib/hooks/useThemes';
import { SongList } from '@/components/songs/SongList';

interface ThemeDetailViewProps {
  themeId: string;
}

/** A theme's header plus its paginated catalogue of tagged songs. */
export function ThemeDetailView({ themeId }: ThemeDetailViewProps) {
  const t = useTranslations('themes');
  const theme = useTheme(themeId);
  const songs = useThemeSongs(themeId, 1, 50);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Link href="/themes" className="text-sm text-text-secondary hover:text-text-primary">
        ← {t('backToThemes')}
      </Link>

      <h1 className="mb-8 mt-4 flex items-center gap-3 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        <span aria-hidden>{theme.data?.emoji ?? '🎵'}</span>
        {theme.data?.name ?? '…'}
      </h1>

      <SongList
        songs={songs.data?.data}
        isLoading={songs.isLoading}
        isError={songs.isError}
        emptyMessage={t('emptySongs')}
      />
    </main>
  );
}
