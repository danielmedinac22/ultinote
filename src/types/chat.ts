import type { FolderType } from "@/lib/constants";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  contextNoteIds: string[];
  createdAt: string;
  actions?: ChatAction[];
}

export interface ChatContext {
  noteId: string;
  title: string;
  content: string;
  folder: string;
  similarity: number;
}

export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  message: ChatMessage;
  context: ChatContext[];
}

// Chat Actions (OpenAI Function Calling)
export type ChatActionType = "search_notes" | "create_note" | "update_note" | "move_note";
export type ChatActionStatus = "pending" | "confirmed" | "rejected" | "completed" | "executed";

export interface ChatAction {
  id: string;
  type: ChatActionType;
  status: ChatActionStatus;
  params: SearchNotesParams | CreateNoteParams | UpdateNoteParams | MoveNoteParams;
  result?: SearchNotesResult | NoteResult;
}

// Action Parameters
export interface SearchNotesParams {
  query: string;
  folder?: FolderType;
  limit?: number;
}

export interface CreateNoteParams {
  title: string;
  content: string;
  folder: FolderType;
  tags?: string[];
}

export interface UpdateNoteParams {
  noteId: string;
  content: string;
  mode: "append" | "replace";
  tags?: string[];
}

export interface MoveNoteParams {
  noteId: string;
  targetFolder: FolderType;
}

// Action Results
export interface SearchNotesResult {
  notes: Array<{
    id: string;
    title: string;
    content: string;
    folder: string;
    similarity?: number;
  }>;
}

export interface NoteResult {
  id: string;
  title: string;
  folder: string;
  success: boolean;
  error?: string;
}
