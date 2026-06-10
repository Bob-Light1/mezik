'use client';

import { useEffect, useRef } from 'react';
import { usePlayerStore } from '@/lib/stores/player.store';
import { useSongStream } from '@/lib/hooks/useSongs';
import { createController, type PlaybackController } from '@/lib/audio/controller';

/**
 * Headless audio engine. Holds the single playback controller in a ref (the
 * underlying Howl / hls.js media element is not serialisable, so it must never
 * live in the store — CLAUDE.md §8.1) and drives it from the player store. The
 * controller resolves from the backend StreamDescriptor: hls.js for HLS on MSE
 * browsers, Howler for native-HLS (Safari) and the MP3 preview/file elsewhere.
 *
 * Rendered through a dynamic `ssr: false` import so media APIs are only touched
 * in the browser. Renders no DOM of its own.
 */
export default function AudioEngine() {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const pendingSeek = usePlayerStore((s) => s.pendingSeek);
  const setSeek = usePlayerStore((s) => s.setSeek);

  const controllerRef = useRef<PlaybackController | null>(null);
  const rafRef = useRef<number | null>(null);

  const { data: stream } = useSongStream(currentSong?.id ?? '');

  // Build (and tear down) the controller whenever the resolved stream changes.
  useEffect(() => {
    if (!stream) return;

    const controller = createController(stream, {
      volume: usePlayerStore.getState().volume,
      // Reading the action from the store avoids rebuilding the controller when
      // the queue position changes.
      onEnd: () => usePlayerStore.getState().playNext(),
    });
    controllerRef.current = controller;

    if (usePlayerStore.getState().isPlaying) controller.play();

    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, [stream]);

  // Mirror the store's play/pause state onto the active controller.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (isPlaying) {
      controller.play();
    } else {
      controller.pause();
    }
  }, [isPlaying, stream]);

  // Volume changes apply live without rebuilding the controller.
  useEffect(() => {
    controllerRef.current?.setVolume(volume);
  }, [volume]);

  // Apply a UI-requested seek to the media element, then clear the request.
  useEffect(() => {
    if (pendingSeek === null) return;
    controllerRef.current?.seekTo(pendingSeek);
    usePlayerStore.getState().clearPendingSeek();
  }, [pendingSeek]);

  // While playing, report the playback position to the store at frame rate so
  // the waveform/seek UI can follow it.
  useEffect(() => {
    if (!isPlaying) return;

    const tick = () => {
      const controller = controllerRef.current;
      if (controller) setSeek(controller.position());
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, setSeek]);

  return null;
}
