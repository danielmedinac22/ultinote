"use client";

import { cn } from "@/lib/utils";
import type { ChatMessage as ChatMessageType, ChatAction, ChatContext } from "@/types/chat";
import { User, Brain } from "lucide-react";
import { renderMarkdown } from "@/lib/markdown";
import { ChatActionCard } from "./chat-action-card";
import { NoteReferencesList } from "./note-reference";
import { ThinkingIndicator } from "./thinking-indicator";

interface ChatMessageProps {
  message: ChatMessageType;
  context?: ChatContext[];
  onConfirmAction?: (action: ChatAction) => Promise<void>;
  onRejectAction?: (action: ChatAction) => void;
  onRequestEdit?: (title: string) => void;
}

export function ChatMessage({
  message,
  context,
  onConfirmAction,
  onRejectAction,
  onRequestEdit,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  const handleConfirm = async (action: ChatAction) => {
    if (onConfirmAction) {
      await onConfirmAction(action);
    }
  };

  const handleReject = (action: ChatAction) => {
    if (onRejectAction) {
      onRejectAction(action);
    }
  };

  return (
    <div
      className={cn(
        "flex gap-3 p-4 transition-colors duration-150",
        isUser ? "bg-muted/30" : "bg-transparent"
      )}
    >
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg",
          isUser
            ? "bg-chat-accent/10 text-chat-accent"
            : "bg-card border border-border/50"
        )}
      >
        {isUser ? (
          <User className="h-4 w-4" />
        ) : (
          <Brain className="h-4 w-4 text-chat-accent" />
        )}
      </div>
      <div className="flex-1 space-y-2 overflow-hidden min-w-0">
        <div className="text-[11px] font-medium text-muted-foreground/70 uppercase tracking-wide">
          {isUser ? "Tú" : "UltiNote AI"}
        </div>
        {isUser ? (
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
            {message.content}
          </p>
        ) : (
          <>
            {!message.content ? (
              <ThinkingIndicator />
            ) : (
              <div
                className="prose-note text-sm leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(message.content),
                }}
              />
            )}

            {/* Note References */}
            {context && context.length > 0 && (
              <div className="mt-4 pt-3 border-t border-border/30">
                <NoteReferencesList notes={context} variant="chip" maxVisible={3} />
              </div>
            )}

            {/* Render action cards for assistant messages */}
            {message.actions && message.actions.length > 0 && (
              <div className="mt-4 space-y-2">
                {message.actions.map((action) => (
                  <ChatActionCard
                    key={action.id}
                    action={action}
                    onConfirm={handleConfirm}
                    onReject={handleReject}
                    onRequestEdit={onRequestEdit}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
