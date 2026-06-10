import type { Role, TranslationStatus } from './enums';

/**
 * Public, serialized entity shapes as returned by the API and consumed by the
 * frontend. These are intentionally NOT the Prisma models: sensitive columns
 * (passwordHash, twoFASecret) are omitted and DateTime values are ISO strings
 * (JSON has no Date). Storage keys (R2 object keys) are exposed as-is; the API
 * presigns them on demand.
 */

export interface PublicUser {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: Role;
  locale: string;
  isEmailVerified: boolean;
  isBanned: boolean;
  isTwoFAEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Artist {
  id: string;
  userId: string;
  stageName: string;
  bio: string | null;
  avatarKey: string | null;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Artist as returned by the list endpoint: trimmed fields plus a song count. */
export interface ArtistListItem {
  id: string;
  stageName: string;
  bio: string | null;
  avatarKey: string | null;
  verified: boolean;
  _count: { songs: number };
}

/** Full artist detail (the `:id` endpoint): the profile plus albums and a song count. */
export interface ArtistDetail extends Artist {
  albums: Album[];
  _count: { songs: number };
}

export interface Song {
  id: string;
  title: string;
  artistId: string;
  albumId: string | null;
  genreId: string;
  audioKey: string | null;
  coverKey: string | null;
  hlsKey: string | null;
  previewKey: string | null;
  duration: number | null;
  bpm: number | null;
  releaseDate: string | null;
  playCount: number;
  likeCount: number;
  downloadCount: number;
  waveform: number[] | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  coverUrl: string | null;
  createdAt: string;
}

export interface Album {
  id: string;
  title: string;
  artistId: string;
  coverKey: string | null;
  releaseYear: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Theme {
  id: string;
  name: string;
  slug: string;
  emoji: string | null;
  createdAt: string;
}

/** Playlist as returned by the list endpoint: counts only, no nested songs. */
export interface PlaylistSummary {
  id: string;
  userId: string;
  name: string;
  isPublic: boolean;
  coverKey: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { songs: number };
}

/** A song within a playlist, carrying its ordering position. */
export interface PlaylistSong {
  id: string;
  playlistId: string;
  songId: string;
  position: number;
  addedAt: string;
  song: Song;
}

/** Full playlist detail with its ordered songs (the `:id` endpoint). */
export interface Playlist {
  id: string;
  userId: string;
  name: string;
  isPublic: boolean;
  coverKey: string | null;
  createdAt: string;
  updatedAt: string;
  songs: PlaylistSong[];
  _count: { songs: number };
}

/** A single song within an event line-up, carrying its ordering position. */
export interface EventSong {
  id: string;
  eventId: string;
  songId: string;
  position: number;
  song: Song;
}

/**
 * Scheduled listening session hosted by an artist. The list endpoint embeds an
 * artist summary and a song count; the detail endpoint additionally embeds the
 * ordered `songs` line-up.
 */
export interface Event {
  id: string;
  artistId: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  artist?: { id: string; stageName: string };
  songs?: EventSong[];
  _count?: { songs: number };
}

/** A single LRC-style synced lyric line: text shown from `time` seconds. */
export interface LyricLine {
  time: number;
  text: string;
}

export interface Lyrics {
  id: string;
  songId: string;
  contentRaw: string;
  lang: string;
  /** Ordered synced timestamps; null when only plain (unsynced) lyrics exist. */
  syncedTimestamps: LyricLine[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface LyricsTranslation {
  id: string;
  lyricsId: string;
  targetLang: string;
  translatedContent: string | null;
  status: TranslationStatus;
  createdAt: string;
  updatedAt: string;
}
