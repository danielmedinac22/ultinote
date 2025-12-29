"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { AUTOSAVE_DELAY } from "@/lib/constants";

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

interface UseAutosaveOptions {
  noteId: string;
  content: string;
  title: string;
  delay?: number;
  enabled?: boolean;
}

const EMBEDDING_DELAY = 3000; // 3 seconds after save to generate embedding

export function useAutosave({
  noteId,
  content,
  title,
  delay = AUTOSAVE_DELAY,
  enabled = true,
}: UseAutosaveOptions) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const lastSavedRef = useRef({ content, title });
  const lastEmbeddedRef = useRef({ content, title });
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const embedTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  // Generate embedding for the note
  const generateEmbedding = useCallback(async () => {
    try {
      await fetch("/api/embeddings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId }),
      });
      lastEmbeddedRef.current = { content, title };
    } catch (error) {
      console.error("Embedding generation failed:", error);
    }
  }, [noteId, content, title]);

  // Force save function
  const save = useCallback(async () => {
    const currentContent = content;
    const currentTitle = title;

    // Check if there are actual changes
    if (
      currentContent === lastSavedRef.current.content &&
      currentTitle === lastSavedRef.current.title
    ) {
      return;
    }

    if (!enabled) return;

    setStatus("saving");

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: currentContent, title: currentTitle }),
      });

      if (!response.ok) throw new Error("Save failed");

      lastSavedRef.current = { content: currentContent, title: currentTitle };
      if (isMountedRef.current) {
        setStatus("saved");
      }

      // Schedule embedding generation after successful save
      // Only if content has changed significantly since last embedding
      if (
        currentContent !== lastEmbeddedRef.current.content ||
        currentTitle !== lastEmbeddedRef.current.title
      ) {
        if (embedTimeoutRef.current) {
          clearTimeout(embedTimeoutRef.current);
        }
        embedTimeoutRef.current = setTimeout(() => {
          generateEmbedding();
        }, EMBEDDING_DELAY);
      }
    } catch (error) {
      console.error("Autosave failed:", error);
      if (isMountedRef.current) {
        setStatus("error");
      }
    }
  }, [noteId, content, title, enabled, generateEmbedding]);

  // Debounced autosave
  useEffect(() => {
    if (!enabled) return;

    const hasChanges =
      content !== lastSavedRef.current.content ||
      title !== lastSavedRef.current.title;

    if (hasChanges) {
      setStatus("unsaved");

      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        save();
      }, delay);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [content, title, delay, enabled, save]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (embedTimeoutRef.current) {
        clearTimeout(embedTimeoutRef.current);
      }
    };
  }, []);

  const hasChanges =
    content !== lastSavedRef.current.content ||
    title !== lastSavedRef.current.title;

  return {
    status,
    save,
    hasChanges,
  };
}
