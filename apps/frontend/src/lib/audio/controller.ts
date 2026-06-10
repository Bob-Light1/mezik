import { Howl } from 'howler';
import Hls from 'hls.js';
import type { StreamDescriptor } from '@mezik/types';

/**
 * Uniform playback surface so the AudioEngine can drive any underlying backend
 * (Howler or hls.js) through the same calls. Positions are in seconds.
 */
export interface PlaybackController {
  play(): void;
  pause(): void;
  isPlaying(): boolean;
  setVolume(volume: number): void;
  /** Current playback position in seconds. */
  position(): number;
  /** Jump to an absolute position in seconds. */
  seekTo(seconds: number): void;
  destroy(): void;
}

interface ControllerOptions {
  volume: number;
  onEnd: () => void;
}

/** True when the browser can play HLS natively (Safari, iOS) — no MSE needed. */
function nativeHlsSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const audio = document.createElement('audio');
  return audio.canPlayType('application/vnd.apple.mpegurl') !== '';
}

/**
 * Howler-backed controller. Used for progressive MP3 (preview/file) and for HLS
 * on browsers with native manifest support, per CLAUDE.md §8.2.
 */
class HowlerController implements PlaybackController {
  private readonly howl: Howl;

  constructor(src: string, format: string[], { volume, onEnd }: ControllerOptions) {
    this.howl = new Howl({
      src: [src],
      format,
      html5: true, // Required for streaming and HLS.
      volume,
      onend: onEnd,
    });
  }

  play(): void {
    if (!this.howl.playing()) this.howl.play();
  }

  pause(): void {
    this.howl.pause();
  }

  isPlaying(): boolean {
    return this.howl.playing();
  }

  setVolume(volume: number): void {
    this.howl.volume(volume);
  }

  position(): number {
    const pos = this.howl.seek();
    return typeof pos === 'number' ? pos : 0;
  }

  seekTo(seconds: number): void {
    this.howl.seek(seconds);
  }

  destroy(): void {
    this.howl.unload();
  }
}

/**
 * hls.js-backed controller. Feeds an HLS manifest into a managed <audio> element
 * through Media Source Extensions, giving adaptive HLS on browsers without
 * native support (Chrome, Firefox, Edge).
 */
class HlsController implements PlaybackController {
  private readonly audio: HTMLAudioElement;
  private readonly hls: Hls;

  constructor(url: string, { volume, onEnd }: ControllerOptions) {
    this.audio = new Audio();
    this.audio.volume = volume;
    this.audio.preload = 'auto';
    this.audio.addEventListener('ended', onEnd);

    this.hls = new Hls({ enableWorker: true });
    this.hls.loadSource(url);
    this.hls.attachMedia(this.audio);
  }

  play(): void {
    if (this.audio.paused) void this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  isPlaying(): boolean {
    return !this.audio.paused;
  }

  setVolume(volume: number): void {
    this.audio.volume = volume;
  }

  position(): number {
    return this.audio.currentTime;
  }

  seekTo(seconds: number): void {
    this.audio.currentTime = seconds;
  }

  destroy(): void {
    this.hls.destroy();
    this.audio.removeAttribute('src');
    this.audio.load();
  }
}

/**
 * Builds the right controller for a stream descriptor: hls.js for HLS manifests
 * on MSE browsers, Howler for native-HLS browsers and progressive MP3. Must be
 * called in the browser only (it reads `document` / constructs media elements).
 */
export function createController(
  stream: StreamDescriptor,
  options: ControllerOptions,
): PlaybackController {
  if (stream.type === 'hls' && !nativeHlsSupported() && Hls.isSupported()) {
    return new HlsController(stream.url, options);
  }

  const format = stream.type === 'hls' ? ['m3u8'] : ['mp3'];
  return new HowlerController(stream.url, format, options);
}
