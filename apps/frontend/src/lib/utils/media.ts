import { API_URL } from '@/lib/api/client';

/**
 * Resolves a stored R2 cover/avatar object key (e.g. `artists/{id}/covers/600.webp`)
 * to the API's public image endpoint, which 302-redirects to a short-lived
 * presigned URL. Returns `null` when there is no key, so callers can fall back to
 * a placeholder. The URL is stable for a given key, keeping `next/image` cacheable.
 */
export function mediaImageUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  return `${API_URL}/media/image?key=${encodeURIComponent(key)}`;
}
