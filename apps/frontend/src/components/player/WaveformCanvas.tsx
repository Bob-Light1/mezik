'use client';

import { useCallback, useEffect, useRef } from 'react';
import { usePlayerStore } from '@/lib/stores/player.store';

/**
 * Renders the compact, precomputed waveform (the ~200-sample array the backend
 * stores on each song) to a canvas, with a gold progress cursor (CLAUDE.md §8.3).
 *
 * It deliberately does NOT decode audio in the browser — it draws the supplied
 * peaks directly, which is why a heavyweight decoder (WaveSurfer) is unnecessary
 * here. Clicking the waveform requests an absolute seek through the player store,
 * which the AudioEngine applies to the active media element.
 */
export function WaveformCanvas({ className }: { className?: string }) {
  const peaks = usePlayerStore((s) => s.currentSong?.waveform ?? null);
  const duration = usePlayerStore((s) => s.currentSong?.duration ?? null);
  const seek = usePlayerStore((s) => s.seek);
  const seekTo = usePlayerStore((s) => s.seekTo);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Read the resolved CSS token colours once per paint so the canvas matches the
  // design system rather than hardcoding hex values.
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !peaks || peaks.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    canvas.width = cssWidth * dpr;
    canvas.height = cssHeight * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const styles = getComputedStyle(canvas);
    const playedColor = styles.getPropertyValue('--color-accent-gold').trim() || '#c9a84c';
    const remainingColor = styles.getPropertyValue('--color-border').trim() || '#2a2d38';

    const progress = duration && duration > 0 ? Math.min(seek / duration, 1) : 0;
    const max = Math.max(...peaks, 1);
    const barCount = peaks.length;
    const gap = 1;
    const barWidth = Math.max((cssWidth - gap * (barCount - 1)) / barCount, 1);
    const playedBars = Math.floor(progress * barCount);

    for (let i = 0; i < barCount; i += 1) {
      const amplitude = peaks[i] / max;
      const barHeight = Math.max(amplitude * cssHeight, 2);
      const x = i * (barWidth + gap);
      const y = (cssHeight - barHeight) / 2;
      ctx.fillStyle = i <= playedBars ? playedColor : remainingColor;
      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }, [peaks, duration, seek]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Repaint on resize so the bars stay crisp across breakpoints.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  const handleSeek = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas || !duration || duration <= 0) return;
      const rect = canvas.getBoundingClientRect();
      const fraction = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
      seekTo(fraction * duration);
    },
    [duration, seekTo],
  );

  if (!peaks || peaks.length === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      onClick={handleSeek}
      className={className}
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={duration ?? 0}
      aria-valuenow={Math.floor(seek)}
    />
  );
}
