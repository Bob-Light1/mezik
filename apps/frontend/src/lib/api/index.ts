/**
 * Public surface of the typed API client. Components and React Query hooks
 * import from here; they never call `fetch` directly (CLAUDE.md §13).
 */
export { apiFetch, ApiError, type ApiFetchOptions } from './client';
export { authApi, type AuthSession, type TwoFASetup } from './auth.api';
export { usersApi } from './users.api';
export {
  donationsApi,
  type CreateDonationInput,
  type DonationIntent,
  type DonationRow,
} from './donations.api';
export {
  adminApi,
  type AdminStats,
  type AdminUserRow,
  type AuditLogRow,
} from './admin.api';
export { songsApi } from './songs.api';
export { artistsApi } from './artists.api';
export { lyricsApi } from './lyrics.api';
export { chartsApi } from './charts.api';
export { themesApi } from './themes.api';
export {
  playlistsApi,
  type CreatePlaylistInput,
  type UpdatePlaylistInput,
} from './playlists.api';
export { eventsApi } from './events.api';
export { searchApi, type SearchType } from './search.api';
