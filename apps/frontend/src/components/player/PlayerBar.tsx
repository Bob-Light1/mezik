'use client';

import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { WaveformCanvas } from '@/components/player/WaveformCanvas';
import { usePlayerStore } from '@/lib/stores/player.store';

/**
 * Persistent bottom player bar. Rendered once in the locale layout so it survives
 * route changes (CLAUDE.md §8.1). This is the presentational shell wired to
 * `playerStore`; the Howler instance and waveform are integrated separately and
 * read/write the same store. Renders nothing until a song is loaded.
 */
export function PlayerBar() {
  const t = useTranslations('player');
  const { currentSong, isPlaying, togglePlay, playNext, playPrevious } = usePlayerStore();

  if (!currentSong) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-bg-secondary"
      role="region"
      aria-label={t('nowPlaying')}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center gap-4 px-6">
        <div className="min-w-0 w-48 shrink-0">
          <p className="truncate text-sm font-medium text-text-primary">{currentSong.title}</p>
          <p className="truncate text-xs text-text-secondary" aria-live="polite">
            {isPlaying ? t('playing') : t('paused')}
          </p>
        </div>

        <WaveformCanvas className="h-10 flex-1 cursor-pointer" />

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label={t('previous')} onClick={playPrevious}>
            <SkipBack className="h-5 w-5" />
          </Button>
          <Button
            variant="primary"
            size="icon"
            aria-label={isPlaying ? t('pause') : t('play')}
            onClick={togglePlay}
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </Button>
          <Button variant="ghost" size="icon" aria-label={t('next')} onClick={playNext}>
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
