import { create } from 'zustand';

export type ModalId = 'auth' | 'createPlaylist' | 'donate' | null;

/**
 * Transient UI state (CLAUDE.md §7.1): sidebar visibility and the single active
 * modal. Kept separate from server state (React Query) and player state.
 */
interface UiState {
  sidebarOpen: boolean;
  activeModal: ModalId;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  openModal: (modal: Exclude<ModalId, null>) => void;
  closeModal: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  activeModal: null,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),
}));
