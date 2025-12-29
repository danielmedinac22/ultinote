"use client";

import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, FileText, User, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatContext as ChatContextType } from "@/types/chat";

interface ChatContextProps {
  context: ChatContextType[];
  onOpenSettings?: () => void;
}

export function ChatContext({ context, onOpenSettings }: ChatContextProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasSystemContext, setHasSystemContext] = useState(false);

  // Check if user has system context configured
  useEffect(() => {
    const checkSystemContext = async () => {
      try {
        const response = await fetch("/api/system-context");
        if (response.ok) {
          const data = await response.json();
          setHasSystemContext(!!data.content && data.content.trim().length > 0);
        }
      } catch {
        setHasSystemContext(false);
      }
    };
    checkSystemContext();
  }, []);

  const hasContext = context.length > 0 || hasSystemContext;

  if (!hasContext) return null;

  return (
    <div className="border-b bg-muted/30">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between px-4 py-2 text-xs text-muted-foreground hover:bg-muted/50 transition-colors"
      >
        <span className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {hasSystemContext && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 text-primary">
                <User className="h-3 w-3" />
                Mi Contexto
              </span>
            )}
            {context.length > 0 && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-muted">
                <FileText className="h-3 w-3" />
                {context.length} nota{context.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </span>
        {isExpanded ? (
          <ChevronUp className="h-3 w-3" />
        ) : (
          <ChevronDown className="h-3 w-3" />
        )}
      </button>
      {isExpanded && (
        <div className="px-4 pb-3 space-y-2">
          {hasSystemContext && (
            <div className="flex items-center justify-between text-xs p-2 rounded bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-primary" />
                <span className="text-foreground font-medium">
                  Contexto personal activo
                </span>
              </div>
              {onOpenSettings && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSettings();
                  }}
                  className="text-primary hover:text-primary/80 transition-colors"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
          {context.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                Notas de contexto
              </p>
              {context.map((note) => (
                <div
                  key={note.noteId}
                  className="flex items-center justify-between text-xs p-1.5 rounded hover:bg-muted/50"
                >
                  <span className="truncate flex-1 text-foreground">
                    {note.title}
                  </span>
                  <span
                    className={cn(
                      "ml-2 px-1.5 py-0.5 rounded text-[10px]",
                      note.similarity > 0.7
                        ? "bg-green-500/20 text-green-600 dark:text-green-400"
                        : note.similarity > 0.5
                        ? "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {Math.round(note.similarity * 100)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
