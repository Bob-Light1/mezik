'use client';

import { useTranslations } from 'next-intl';
import { useLyrics } from '@/lib/hooks/useLyrics';
import { useActiveLyricLine } from '@/lib/hooks/useActiveLyricLine';
import { usePlayerStore } from '@/lib/stores/player.store';
import { Skeleton } from '@/components/common/Skeleton';
import { cn } from '@/lib/utils/cn';

/**
 * Time-synced lyrics for a song. Highlights the active line and lets the listener
 * jump to any synced line by clicking it. Falls back to plain (unsynced) text
 * when the song only has raw lyrics, and renders an empty state when none exist.
 */
export function LyricsPanel({ songId }: { songId: string }) {
  const t = useTranslations('lyrics');
  const seekTo = usePlayerStore((s) => s.seekTo);
  const { data: lyrics, isLoading } = useLyrics(songId);

  const lines = lyrics?.syncedTimestamps ?? [];
  const activeIndex = useActiveLyricLine(lines);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-5 w-2/3" />
        ))}
      </div>
    );
  }

  if (!lyrics) {
    return <p className="text-sm text-text-secondary">{t('none')}</p>;
  }

  // Synced lyrics: interactive, highlighted line-by-line.
  if (lines.length > 0) {
    return (
      <div className="flex flex-col gap-2" aria-live="polite">
        {lines.map((line, index) => (
          <button
            key={`${line.time}-${index}`}
            type="button"
            onClick={() => seekTo(line.time)}
            className={cn(
              'text-left text-base transition-all duration-300',
              index === activeIndex
                ? 'scale-[1.02] font-medium text-accent-gold'
                : 'text-text-secondary hover:text-text-primary',
            )}
          >
            {line.text || '♪'}
          </button>
        ))}
      </div>
    );
  }

  // Unsynced fallback: render the raw content as preformatted text.
  return (
    <p className="whitespace-pre-line text-base leading-relaxed text-text-secondary">
      {lyrics.contentRaw}
    </p>
  );
}
