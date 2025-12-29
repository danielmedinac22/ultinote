"use client";

import Link from "next/link";
import { formatDate, extractExcerpt } from "@/lib/utils";
import type { Note } from "@/types";

interface NoteCardProps {
  note: Note;
}

export function NoteCard({ note }: NoteCardProps) {
  const excerpt = extractExcerpt(note.content);

  return (
    <Link
      href={`/${note.folder}/${note.id}`}
      className="group block rounded-lg border border-border/50 bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-chat-accent/30 hover:shadow-sm active:scale-[0.99]"
    >
      <h3 className="font-medium leading-tight line-clamp-1 transition-colors group-hover:text-chat-accent">{note.title}</h3>
      {excerpt && (
        <p className="mt-1.5 text-sm text-muted-foreground/80 line-clamp-2">
          {excerpt}
        </p>
      )}
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground/70">
        <time dateTime={note.updated_at}>{formatDate(note.updated_at)}</time>
        {note.tags.length > 0 && (
          <>
            <span className="text-border/50">•</span>
            <div className="flex gap-1.5 overflow-hidden">
              {note.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted/70 px-2 py-0.5 text-muted-foreground text-[10px] font-medium"
                >
                  {tag}
                </span>
              ))}
              {note.tags.length > 3 && (
                <span className="text-muted-foreground/50 text-[10px]">
                  +{note.tags.length - 3}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </Link>
  );
}
