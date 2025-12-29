"use client";

import { notFound } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NoteList } from "@/components/notes/note-list";
import { DropZone } from "@/components/upload/drop-zone";
import { useNotes } from "@/hooks/use-notes";
import { FOLDERS, type FolderType } from "@/lib/constants";

interface FolderPageProps {
  params: { folder: string };
}

export default function FolderPage({ params }: FolderPageProps) {
  const { folder } = params;

  // Validate folder
  const isValidFolder = FOLDERS.some((f) => f.id === folder);
  if (!isValidFolder) {
    notFound();
  }

  const folderType = folder as FolderType;
  const { data: notes, isLoading } = useNotes(folderType);
  const folderInfo = FOLDERS.find((f) => f.id === folder);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {folderInfo?.description}
          </p>
        </div>
        <Button asChild>
          <Link href={`/${folder}/new`}>
            <Plus className="mr-2 h-4 w-4" />
            New Note
          </Link>
        </Button>
      </div>

      <DropZone folder={folderType} />

      <NoteList
        notes={notes}
        isLoading={isLoading}
        emptyMessage={`No notes in ${folderInfo?.label}`}
      />
    </div>
  );
}
