import type { FolderType } from "@/lib/constants";

export interface Note {
  id: string;
  title: string;
  content: string;
  folder: FolderType;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface NoteInsert {
  title?: string;
  content?: string;
  folder?: FolderType;
  tags?: string[];
}

export interface NoteUpdate {
  title?: string;
  content?: string;
  folder?: FolderType;
  tags?: string[];
}

export interface NotesFilter {
  folder?: FolderType;
  tags?: string[];
  dateFrom?: string;
  dateTo?: string;
  query?: string;
}

export interface SearchResult extends Note {
  rank: number;
}
