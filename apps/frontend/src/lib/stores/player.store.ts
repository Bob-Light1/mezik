import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Song } from '@mezik/types';

export type RepeatMode = 'off' | 'one' | 'all';

/**
 * Global audio player state (CLAUDE.md §7.1). The Howler instance itself is NOT
 * stored here — it is held in a ref by the player component because it is not
 * serialisable. Only `volume` is persisted to localStorage; transient playback
 * state (queue, current song, seek) is intentionally in-memory.
 */
interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  currentIndex: number;
  isPlaying: boolean;
  volume: number;
  seek: number;
  /**
   * A seek requested by the UI but not yet applied to the media element. The
   * AudioEngine watches this, performs the actual seek, then clears it. Decouples
   * the waveform/seek UI from the (non-serialisable) playback controller.
   */
  pendingSeek: number | null;
  repeatMode: RepeatMode;
  shuffleMode: boolean;

  playSong: (song: Song, queue?: Song[]) => void;
  togglePlay: () => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setSeek: (seek: number) => void;
  seekTo: (seconds: number) => void;
  clearPendingSeek: () => void;
  setVolume: (volume: number) => void;
  playNext: () => void;
  playPrevious: () => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
}

const REPEAT_CYCLE: Record<RepeatMode, RepeatMode> = {
  off: 'all',
  all: 'one',
  one: 'off',
};

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      currentSong: null,
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      volume: 0.8,
      seek: 0,
      pendingSeek: null,
      repeatMode: 'off',
      shuffleMode: false,

      playSong: (song, queue) => {
        const nextQueue = queue ?? [song];
        const index = nextQueue.findIndex((s) => s.id === song.id);
        set({
          currentSong: song,
          queue: nextQueue,
          currentIndex: index === -1 ? 0 : index,
          isPlaying: true,
          seek: 0,
        });
      },

      togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setSeek: (seek) => set({ seek }),
      seekTo: (seconds) => set({ seek: seconds, pendingSeek: seconds }),
      clearPendingSeek: () => set({ pendingSeek: null }),
      setVolume: (volume) => set({ volume }),

      playNext: () => {
        const { queue, currentIndex, repeatMode } = get();
        if (queue.length === 0) return;
        let next = currentIndex + 1;
        if (next >= queue.length) {
          if (repeatMode === 'off') {
            set({ isPlaying: false });
            return;
          }
          next = 0;
        }
        set({ currentIndex: next, currentSong: queue[next], isPlaying: true, seek: 0 });
      },

      playPrevious: () => {
        const { queue, currentIndex } = get();
        if (queue.length === 0) return;
        const prev = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
        set({ currentIndex: prev, currentSong: queue[prev], isPlaying: true, seek: 0 });
      },

      toggleRepeat: () => set((state) => ({ repeatMode: REPEAT_CYCLE[state.repeatMode] })),
      toggleShuffle: () => set((state) => ({ shuffleMode: !state.shuffleMode })),
    }),
    {
      name: 'mezik-player',
      storage: createJSONStorage(() => localStorage),
      // Persist only durable preferences; never the transient queue/seek.
      partialize: (state) => ({ volume: state.volume }),
    },
  ),
);
