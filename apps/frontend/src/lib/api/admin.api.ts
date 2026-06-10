import type { PublicUser, PaginatedResponse } from '@mezik/types';
import { apiFetch } from './client';

/** Aggregated dashboard counters returned by `GET /admin/stats`. */
export interface AdminStats {
  users: { total: number; newLast30d: number };
  artists: { total: number };
  songs: { total: number };
  donations: { totalAmountCents: number };
  topSongs: Array<{
    id: string;
    title: string;
    playCount: number;
    likeCount: number;
    artist: { stageName: string };
  }>;
}

/** A user row in the admin user table. */
export interface AdminUserRow {
  id: string;
  email: string;
  username: string;
  role: PublicUser['role'];
  isEmailVerified: boolean;
  isTwoFAEnabled: boolean;
  isBanned?: boolean;
  createdAt: string;
  artist: { id: string; stageName: string } | null;
}

/** An audit-log entry as returned by `GET /admin/audit-logs`. */
export interface AuditLogRow {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
  user: { id: string; username: string; email: string } | null;
}

/**
 * Admin console endpoints. Every route requires the ADMIN role (and 2FA) on the
 * backend; calls fail with 403 for anyone else.
 */
export const adminApi = {
  stats: () => apiFetch<AdminStats>('/admin/stats'),

  users: (page = 1, limit = 50) =>
    apiFetch<PaginatedResponse<AdminUserRow>>('/admin/users', { query: { page, limit } }),

  auditLogs: (page = 1, limit = 50, userId?: string) =>
    apiFetch<PaginatedResponse<AuditLogRow>>('/admin/audit-logs', {
      query: { page, limit, userId },
    }),

  banUser: (id: string) =>
    apiFetch<PublicUser>(`/admin/users/${id}/ban`, { method: 'PATCH' }),

  unbanUser: (id: string) =>
    apiFetch<PublicUser>(`/admin/users/${id}/unban`, { method: 'PATCH' }),
};
