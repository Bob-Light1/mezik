'use client';

import { useEffect, useRef, useState } from 'react';
import type { LyricLine } from '@mezik/types';
import { usePlayerStore } from '@/lib/stores/player.store';

/**
 * Tracks which synced lyric line is active for the current playback position.
 *
 * Runs a requestAnimationFrame loop that reads the player's `seek` (published by
 * the AudioEngine) and binary-searches for the last line whose timestamp has
 * passed. The active index is held in a ref and only promoted to state when it
 * actually changes, so the panel re-renders at most once per line rather than on
 * every frame (CLAUDE.md §8.4).
 *
 * @param lines - Ordered synced timestamps for the song. Pass a stable reference.
 * @returns The index of the active line, or -1 before the first line.
 */
export function useActiveLyricLine(lines: LyricLine[]): number {
  const [activeIndex, setActiveIndex] = useState(-1);
  const activeRef = useRef(-1);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    activeRef.current = -1;
    setActiveIndex(-1);
    if (lines.length === 0) return;

    const findIndex = (time: number): number => {
      let lo = 0;
      let hi = lines.length - 1;
      let result = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (lines[mid].time <= time) {
          result = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      return result;
    };

    const tick = () => {
      const index = findIndex(usePlayerStore.getState().seek);
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActiveIndex(index);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [lines]);

  return activeIndex;
}
