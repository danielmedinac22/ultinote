"use client";

import { useRouter } from "next/navigation";
import { FileText, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatContext } from "@/types/chat";

interface NoteReferenceProps {
  note: ChatContext;
  variant?: "chip" | "card";
  className?: string;
}

export function NoteReference({
  note,
  variant = "chip",
  className,
}: NoteReferenceProps) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/${note.folder}/${note.noteId}`);
  };

  const getSimilarityColor = (similarity: number) => {
    if (similarity >= 0.7) return "text-emerald-500 bg-emerald-500/10";
    if (similarity >= 0.5) return "text-amber-500 bg-amber-500/10";
    return "text-muted-foreground bg-muted";
  };

  if (variant === "card") {
    return (
      <button
        onClick={handleClick}
        className={cn(
          "group w-full text-left p-3 rounded-lg",
          "bg-chat-surface-elevated border border-chat-border",
          "transition-all duration-200 ease-out",
          "hover:border-chat-accent/30 hover:bg-chat-accent/5",
          "hover:shadow-md hover:scale-[1.01]",
          className
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <div className="mt-0.5 p-1.5 rounded bg-chat-accent/10">
              <FileText className="h-3.5 w-3.5 text-chat-accent" />
            </div>
            <div className="min-w-0">
              <h4 className="font-medium text-sm truncate group-hover:text-chat-accent transition-colors">
                {note.title}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                {note.content.slice(0, 100)}...
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={cn(
                "text-[10px] font-medium px-1.5 py-0.5 rounded",
                getSimilarityColor(note.similarity)
              )}
            >
              {Math.round(note.similarity * 100)}%
            </span>
            <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
      </button>
    );
  }

  // Chip variant (inline)
  return (
    <button
      onClick={handleClick}
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md",
        "text-xs font-medium",
        "bg-chat-accent/10 text-chat-accent border border-chat-accent/20",
        "transition-all duration-150",
        "hover:bg-chat-accent/20 hover:border-chat-accent/40",
        "hover:scale-[1.02]",
        className
      )}
    >
      <FileText className="h-3 w-3" />
      <span className="truncate max-w-[120px]">{note.title}</span>
    </button>
  );
}

interface NoteReferencesListProps {
  notes: ChatContext[];
  variant?: "chip" | "card";
  maxVisible?: number;
}

export function NoteReferencesList({
  notes,
  variant = "chip",
  maxVisible = 3,
}: NoteReferencesListProps) {
  if (notes.length === 0) return null;

  const visibleNotes = notes.slice(0, maxVisible);
  const remainingCount = notes.length - maxVisible;

  if (variant === "card") {
    return (
      <div className="space-y-2">
        <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
          Notas consultadas ({notes.length})
        </p>
        <div className="space-y-2">
          {visibleNotes.map((note) => (
            <NoteReference key={note.noteId} note={note} variant="card" />
          ))}
          {remainingCount > 0 && (
            <p className="text-xs text-muted-foreground text-center py-2">
              +{remainingCount} nota{remainingCount !== 1 ? "s" : ""} más
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      <span className="text-[10px] text-muted-foreground">Basado en:</span>
      {visibleNotes.map((note) => (
        <NoteReference key={note.noteId} note={note} variant="chip" />
      ))}
      {remainingCount > 0 && (
        <span className="text-[10px] text-muted-foreground">
          +{remainingCount} más
        </span>
      )}
    </div>
  );
}
