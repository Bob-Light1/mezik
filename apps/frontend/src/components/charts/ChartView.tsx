'use client';

import { useTranslations } from 'next-intl';
import { useNewSongs, useBestSongs } from '@/lib/hooks/useCharts';
import { SongList } from '@/components/songs/SongList';

interface ChartViewProps {
  board: 'new' | 'best';
}

/**
 * Editorial chart surface shared by `/new` and `/best`. The board prop selects
 * which chart hook to run; both render through the shared {@link SongList}.
 */
export function ChartView({ board }: ChartViewProps) {
  const t = useTranslations('charts');
  // Rules of hooks require both calls; `enabled` ensures only the selected
  // board actually issues a request.
  const newest = useNewSongs(50, board === 'new');
  const best = useBestSongs(50, board === 'best');
  const query = board === 'new' ? newest : best;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-2 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t(`${board}.title`)}
      </h1>
      <p className="mb-8 text-sm text-text-secondary">{t(`${board}.subtitle`)}</p>

      <SongList
        songs={query.data}
        isLoading={query.isLoading}
        isError={query.isError}
        emptyMessage={t('empty')}
      />
    </main>
  );
}
