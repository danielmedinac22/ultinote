"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNoteStore } from "@/stores/note-store";

export function useKeyboardShortcuts() {
  const router = useRouter();
  const { setCommandPaletteOpen, toggleSidebar, setPreviewMode, previewMode } =
    useNoteStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for meta key (Cmd on Mac, Ctrl on Windows/Linux)
      const isMeta = e.metaKey || e.ctrlKey;

      if (!isMeta) return;

      switch (e.key.toLowerCase()) {
        case "k":
          // Cmd+K: Open command palette / search
          e.preventDefault();
          setCommandPaletteOpen(true);
          break;

        case "n":
          // Cmd+N: New note
          e.preventDefault();
          router.push("/inbox/new");
          break;

        case "b":
          // Cmd+B: Toggle sidebar
          e.preventDefault();
          toggleSidebar();
          break;

        case "c":
          // Cmd+Shift+C: Open AI chat
          if (e.shiftKey) {
            e.preventDefault();
            router.push("/chat");
          }
          break;

        case "/":
          // Cmd+/: Toggle preview mode
          e.preventDefault();
          const modes: ("editor" | "split" | "preview")[] = [
            "editor",
            "split",
            "preview",
          ];
          const currentIndex = modes.indexOf(previewMode);
          const nextIndex = (currentIndex + 1) % modes.length;
          setPreviewMode(modes[nextIndex]);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    router,
    setCommandPaletteOpen,
    toggleSidebar,
    setPreviewMode,
    previewMode,
  ]);
}
