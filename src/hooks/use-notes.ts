"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Note, NoteInsert, NoteUpdate, NotesFilter } from "@/types";
import type { FolderType } from "@/lib/constants";

// Fetch all notes with optional filters
async function fetchNotes(filter?: NotesFilter): Promise<Note[]> {
  const params = new URLSearchParams();

  if (filter?.folder) params.set("folder", filter.folder);
  if (filter?.tags?.length) params.set("tags", filter.tags.join(","));

  const response = await fetch(`/api/notes?${params.toString()}`);
  if (!response.ok) throw new Error("Failed to fetch notes");
  return response.json();
}

// Fetch a single note
async function fetchNote(id: string): Promise<Note> {
  const response = await fetch(`/api/notes/${id}`);
  if (!response.ok) throw new Error("Failed to fetch note");
  return response.json();
}

// Create a new note
async function createNote(data: NoteInsert): Promise<Note> {
  const response = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create note");
  return response.json();
}

// Update a note
async function updateNote({
  id,
  ...data
}: NoteUpdate & { id: string }): Promise<Note> {
  const response = await fetch(`/api/notes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update note");
  return response.json();
}

// Delete a note
async function deleteNote(id: string): Promise<void> {
  const response = await fetch(`/api/notes/${id}`, { method: "DELETE" });
  if (!response.ok) throw new Error("Failed to delete note");
}

// Hook to get all notes
export function useNotes(folder?: FolderType) {
  return useQuery({
    queryKey: ["notes", folder],
    queryFn: () => fetchNotes(folder ? { folder } : undefined),
  });
}

// Hook to get a single note
export function useNote(id: string | null) {
  return useQuery({
    queryKey: ["note", id],
    queryFn: () => fetchNote(id!),
    enabled: !!id,
  });
}

// Hook to create a note
export function useCreateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createNote,
    onSuccess: (newNote) => {
      // Invalidate notes list
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      // Add the new note to cache
      queryClient.setQueryData(["note", newNote.id], newNote);
    },
  });
}

// Hook to update a note
export function useUpdateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateNote,
    onSuccess: (updatedNote) => {
      // Update the note in cache
      queryClient.setQueryData(["note", updatedNote.id], updatedNote);
      // Invalidate notes list
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });
}

// Hook to delete a note
export function useDeleteNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteNote,
    onSuccess: (_, deletedId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: ["note", deletedId] });
      // Invalidate notes list
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });
}
