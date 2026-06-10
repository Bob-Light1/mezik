'use client';

import { Play, Pause, Music } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Song } from '@mezik/types';
import { cn } from '@/lib/utils/cn';
import { formatDuration } from '@/lib/utils/format';
import { MediaImage } from '@/components/common/MediaImage';

interface SongCardProps {
  song: Song;
  /** Whether this song is the one currently loaded in the player. */
  isActive?: boolean;
  /** Whether the active song is currently playing (only meaningful if active). */
  isPlaying?: boolean;
  onPlay: () => void;
}

/**
 * A single song row. The whole row is the play affordance; the active track is
 * highlighted in gold and shows a pause glyph while playing.
 */
export function SongCard({ song, isActive = false, isPlaying = false, onPlay }: SongCardProps) {
  const t = useTranslations('player');

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`${isActive && isPlaying ? t('pause') : t('play')} — ${song.title}`}
      className={cn(
        'group flex w-full items-center gap-4 rounded-xl border border-transparent p-3 text-left transition-colors',
        'hover:border-border hover:bg-bg-elevated',
        isActive && 'bg-bg-elevated',
      )}
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-bg-secondary text-text-secondary">
        <MediaImage
          imageKey={song.coverKey}
          alt={song.title}
          sizes="48px"
          className="absolute inset-0 h-full w-full"
          fallback={<Music className="h-5 w-5" aria-hidden />}
        />
        <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/40 group-hover:opacity-100">
          {isActive && isPlaying ? (
            <Pause className="h-5 w-5 text-accent-gold" aria-hidden />
          ) : (
            <Play className="h-5 w-5 text-accent-gold" aria-hidden />
          )}
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block truncate text-sm font-medium',
            isActive ? 'text-accent-gold' : 'text-text-primary',
          )}
        >
          {song.title}
        </span>
        <span className="block truncate text-xs text-text-secondary">
          {song.playCount.toLocaleString()} plays
        </span>
      </span>

      <span className="shrink-0 text-xs tabular-nums text-text-secondary">
        {formatDuration(song.duration)}
      </span>
    </button>
  );
}
