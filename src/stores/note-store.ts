import { create } from "zustand";
import type { Note } from "@/types";

interface NoteStore {
  // UI State
  sidebarOpen: boolean;
  previewMode: "split" | "preview" | "editor";
  commandPaletteOpen: boolean;

  // Current editing state
  currentNote: Note | null;
  isDirty: boolean;
  lastSaved: Date | null;

  // Actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setPreviewMode: (mode: "split" | "preview" | "editor") => void;
  toggleCommandPalette: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setCurrentNote: (note: Note | null) => void;
  markDirty: () => void;
  markSaved: () => void;
}

export const useNoteStore = create<NoteStore>((set) => ({
  // Initial state
  sidebarOpen: true,
  previewMode: "split",
  commandPaletteOpen: false,
  currentNote: null,
  isDirty: false,
  lastSaved: null,

  // Actions
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setPreviewMode: (mode) => set({ previewMode: mode }),
  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setCurrentNote: (note) => set({ currentNote: note, isDirty: false }),
  markDirty: () => set({ isDirty: true }),
  markSaved: () => set({ isDirty: false, lastSaved: new Date() }),
}));
