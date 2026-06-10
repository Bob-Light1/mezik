'use client';

import dynamic from 'next/dynamic';
import { PlayerBar } from './PlayerBar';

// The audio engine touches browser-only APIs (Audio/window) and must never run
// during SSR, so it is loaded with `ssr: false`. `dynamic` with that option is
// only permitted inside a Client Component, which is why this wrapper exists.
const AudioEngine = dynamic(() => import('./AudioEngine'), { ssr: false });

/**
 * Mounts the persistent player once, outside the page slot, so neither the audio
 * engine nor the player bar re-mount on route changes (CLAUDE.md §8.1).
 */
export function PlayerProvider() {
  return (
    <>
      <AudioEngine />
      <PlayerBar />
    </>
  );
}
