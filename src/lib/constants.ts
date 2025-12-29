import {
  Inbox,
  StickyNote,
  Users,
  Scale,
  Brain,
  BookOpen,
  FileOutput,
  Sparkles,
  FolderKanban,
} from "lucide-react";

export const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox, description: "Quick capture" },
  { id: "notes", label: "Notes", icon: StickyNote, description: "Evergreen knowledge" },
  { id: "meetings", label: "Meetings", icon: Users, description: "Meeting notes" },
  { id: "decisions", label: "Decisions", icon: Scale, description: "Decision log" },
  { id: "thinking", label: "Thinking", icon: Brain, description: "Problem exploration" },
  { id: "sources", label: "Sources", icon: BookOpen, description: "References" },
  { id: "outputs", label: "Outputs", icon: FileOutput, description: "Published content" },
  { id: "prompts", label: "Prompts", icon: Sparkles, description: "AI prompts" },
  { id: "projects", label: "Projects", icon: FolderKanban, description: "Project spaces" },
] as const;

export type FolderType = (typeof FOLDERS)[number]["id"];

// System folder (hidden from UI, used for internal notes like "Mi Contexto")
export const SYSTEM_FOLDER = "_system" as const;

export const FOLDER_MAP = Object.fromEntries(
  FOLDERS.map((f) => [f.id, f])
) as Record<FolderType, (typeof FOLDERS)[number]>;

export const KEYBOARD_SHORTCUTS = {
  newNote: { key: "n", meta: true, description: "New note" },
  save: { key: "s", meta: true, description: "Save note" },
  search: { key: "k", meta: true, description: "Search" },
  togglePreview: { key: "/", meta: true, description: "Toggle preview" },
  toggleSidebar: { key: "b", meta: true, description: "Toggle sidebar" },
  openChat: { key: "c", meta: true, shift: true, description: "Open AI chat" },
} as const;

export const AUTOSAVE_DELAY = 2000; // ms
