"use client";

import { useEffect } from "react";
import { notFound, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { NoteEditor } from "@/components/notes/note-editor";
import { useNote, useCreateNote } from "@/hooks/use-notes";
import { FOLDERS, type FolderType } from "@/lib/constants";

interface NotePageProps {
  params: { folder: string; noteId: string };
}

export default function NotePage({ params }: NotePageProps) {
  const { folder, noteId } = params;
  const router = useRouter();
  const createNote = useCreateNote();

  // Validate folder
  const isValidFolder = FOLDERS.some((f) => f.id === folder);
  if (!isValidFolder) {
    notFound();
  }

  const folderType = folder as FolderType;
  const isNewNote = noteId === "new";

  // For existing notes, fetch the data
  const { data: note, isLoading, error } = useNote(isNewNote ? null : noteId);

  // Create new note and redirect
  useEffect(() => {
    if (isNewNote && !createNote.isPending && !createNote.isSuccess) {
      createNote.mutate(
        { folder: folderType },
        {
          onSuccess: (newNote) => {
            router.replace(`/${folder}/${newNote.id}`);
          },
        }
      );
    }
  }, [isNewNote, folderType, createNote, folder, router]);

  // Loading state
  if (isLoading || isNewNote) {
    return (
      <div className="flex h-[calc(100vh-10rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Error or not found
  if (error || !note) {
    notFound();
  }

  return (
    <div className="h-[calc(100vh-10rem)] overflow-hidden">
      <NoteEditor note={note} />
    </div>
  );
}
