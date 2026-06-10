import type { Song, Artist, Album, Theme } from './entities';

/**
 * Transport contracts shared by the API and its clients.
 */

/** Envelope applied to every successful response by the backend TransformInterceptor. */
export interface ApiResponse<T> {
  data: T;
  statusCode: number;
  timestamp: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * Result of `GET /songs/:id/stream`. Tells the client what it may play and how:
 * - `preview`: presigned URL to the 30s MP3 (anonymous callers).
 * - `hls`: an adaptive HLS manifest URL served by the API (authenticated).
 * - `file`: presigned URL to the original audio (authenticated, pre-transcode fallback).
 */
export interface StreamDescriptor {
  type: 'preview' | 'hls' | 'file';
  url: string;
  expiresIn: number;
}

/** One bucket of a federated search response: matched rows plus a total count. */
export interface SearchBucket<T> {
  data: T[];
  total: number;
}

/**
 * Result of `GET /search`. Each bucket is present only when the requested `type`
 * covers it (`type=all` returns every bucket); absent buckets are `undefined`.
 */
export interface SearchResults {
  songs?: SearchBucket<Song>;
  artists?: SearchBucket<Artist>;
  albums?: SearchBucket<Album>;
  themes?: SearchBucket<Theme>;
}
