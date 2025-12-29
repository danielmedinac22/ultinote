"use client";

import { Brain } from "lucide-react";

export function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-3">
      {/* Animated brain icon */}
      <div className="flex h-6 w-6 items-center justify-center">
        <Brain className="h-4 w-4 text-chat-accent animate-thinking-icon" />
      </div>

      {/* Text and dots */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Pensando</span>
        <span className="flex items-center gap-1">
          <span
            className="h-1.5 w-1.5 rounded-full bg-chat-accent animate-thinking-dot"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="h-1.5 w-1.5 rounded-full bg-chat-accent animate-thinking-dot"
            style={{ animationDelay: "150ms" }}
          />
          <span
            className="h-1.5 w-1.5 rounded-full bg-chat-accent animate-thinking-dot"
            style={{ animationDelay: "300ms" }}
          />
        </span>
      </div>
    </div>
  );
}
