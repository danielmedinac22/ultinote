"use client";

import { useRef, useCallback, KeyboardEvent, useEffect } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}

export function ChatInput({ onSend, disabled, value = "", onChange }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Focus textarea when value changes from suggestion click
  useEffect(() => {
    if (value && textareaRef.current) {
      textareaRef.current.focus();
      // Move cursor to end
      textareaRef.current.selectionStart = value.length;
      textareaRef.current.selectionEnd = value.length;
    }
  }, [value]);

  const handleSubmit = useCallback(() => {
    if (value.trim() && !disabled) {
      onSend(value.trim());
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }, [value, disabled, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  const handleInput = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (onChange) {
        onChange(e.target.value);
      }
    },
    [onChange]
  );

  return (
    <div className="flex items-end gap-3 pt-4">
      <div className="relative flex-1">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onInput={handleInput}
          placeholder="Escribe tu mensaje..."
          disabled={disabled}
          className={cn(
            "w-full resize-none rounded-xl px-4 py-3 text-sm",
            "bg-card/50 border border-border/50 backdrop-blur-sm",
            "placeholder:text-muted-foreground/50",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-chat-accent/30 focus-visible:border-chat-accent/40",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "min-h-[48px] max-h-[200px]",
            "transition-all duration-200"
          )}
          rows={1}
        />
      </div>
      <button
        onClick={handleSubmit}
        disabled={disabled || !value.trim()}
        className={cn(
          "shrink-0 h-12 w-12 rounded-xl",
          "flex items-center justify-center",
          "bg-chat-accent text-white",
          "transition-all duration-200 ease-out-expo",
          "hover:bg-chat-accent-muted hover:-translate-y-0.5",
          "active:scale-95 active:translate-y-0",
          "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0",
          value.trim() && !disabled && "animate-pulse-subtle"
        )}
      >
        <Send className="h-5 w-5" />
      </button>
    </div>
  );
}
