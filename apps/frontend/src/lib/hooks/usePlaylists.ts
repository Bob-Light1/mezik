'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { playlistsApi, type CreatePlaylistInput } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/auth.store';

export const playlistKeys = {
  all: ['playlists'] as const,
  detail: (id: string) => ['playlist', id] as const,
};

/** The current user's playlists. Disabled until authenticated. */
export function usePlaylists() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: playlistKeys.all,
    queryFn: () => playlistsApi.list(),
    enabled: isAuthenticated,
  });
}

/** A single playlist with its ordered songs. */
export function usePlaylist(id: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: playlistKeys.detail(id),
    queryFn: () => playlistsApi.getById(id),
    enabled: isAuthenticated && id.length > 0,
  });
}

/** Creates a playlist and refreshes the listing. */
export function useCreatePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePlaylistInput) => playlistsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: playlistKeys.all });
    },
  });
}

/** Deletes a playlist and refreshes the listing. */
export function useDeletePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => playlistsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: playlistKeys.all });
    },
  });
}

/** Adds a song to a playlist and refreshes that playlist's detail. */
export function useAddSongToPlaylist(playlistId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (songId: string) => playlistsApi.addSong(playlistId, songId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: playlistKeys.detail(playlistId) });
      queryClient.invalidateQueries({ queryKey: playlistKeys.all });
    },
  });
}

/** Removes a song from a playlist and refreshes that playlist's detail. */
export function useRemoveSongFromPlaylist(playlistId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (songId: string) => playlistsApi.removeSong(playlistId, songId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: playlistKeys.detail(playlistId) });
      queryClient.invalidateQueries({ queryKey: playlistKeys.all });
    },
  });
}
