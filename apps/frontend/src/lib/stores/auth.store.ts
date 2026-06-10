import { create } from 'zustand';
import type { PublicUser } from '@mezik/types';

/**
 * Authentication state. The access token is held in memory only — never in
 * localStorage or a non-httpOnly cookie (CLAUDE.md §14). The refresh token lives
 * in an httpOnly cookie managed by the backend and is sent automatically with
 * `credentials: 'include'` on the refresh call.
 */
interface AuthState {
  user: PublicUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  setSession: (user: PublicUser, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  setSession: (user, accessToken) =>
    set({ user, accessToken, isAuthenticated: true }),
  setAccessToken: (accessToken) => set({ accessToken }),
  logout: () => set({ user: null, accessToken: null, isAuthenticated: false }),
}));
