"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { ChatMessage, ChatContext, ChatAction } from "@/types/chat";

interface UseChatReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  isStreaming: boolean;
  currentContext: ChatContext[];
  sendMessage: (message: string, currentNoteId?: string) => Promise<void>;
  clearChat: () => Promise<void>;
  loadHistory: () => Promise<void>;
  confirmAction: (action: ChatAction) => Promise<void>;
  rejectAction: (action: ChatAction) => void;
}

export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentContext, setCurrentContext] = useState<ChatContext[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load chat history on mount
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const response = await fetch("/api/chat");
      if (response.ok) {
        const data = await response.json();
        const formattedMessages: ChatMessage[] = data
          .map((msg: {
            id: string;
            role: string;
            content: string;
            context_note_ids: string[];
            created_at: string;
          }) => ({
            id: msg.id,
            role: msg.role as "user" | "assistant",
            content: msg.content,
            contextNoteIds: msg.context_note_ids || [],
            createdAt: msg.created_at,
          }))
          // Filter out assistant messages with empty content (incomplete responses)
          .filter((msg: ChatMessage) => msg.role === "user" || (msg.role === "assistant" && msg.content));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("Error loading chat history:", error);
    }
  }, []);

  const sendMessage = useCallback(async (message: string, currentNoteId?: string) => {
    if (!message.trim() || isStreaming) return;

    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setIsStreaming(true);
    setCurrentContext([]);

    // Add user message optimistically
    const tempUserMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: message,
      contextNoteIds: [],
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);

    // Add placeholder for assistant response
    const tempAssistantMessage: ChatMessage = {
      id: `temp-assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      contextNoteIds: [],
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempAssistantMessage]);

    try {
      // Build history for context (last 10 messages)
      const history = messages.slice(-10).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, currentNoteId }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let accumulatedContent = "";
      let pendingActions: ChatAction[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.type === "context") {
                setCurrentContext(data.data);
                // Store actions if present
                if (data.actions) {
                  pendingActions = data.actions;
                }
                // Update user message with real ID
                if (data.userMessageId) {
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === tempUserMessage.id
                        ? { ...msg, id: data.userMessageId, contextNoteIds: data.data.map((c: ChatContext) => c.noteId) }
                        : msg
                    )
                  );
                }
              } else if (data.type === "content") {
                accumulatedContent += data.data;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === tempAssistantMessage.id
                      ? { ...msg, content: accumulatedContent }
                      : msg
                  )
                );
              } else if (data.type === "done") {
                // Update actions if present in done event
                if (data.actions) {
                  pendingActions = data.actions;
                }
                // Update assistant message with real ID and actions
                if (data.assistantMessageId) {
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === tempAssistantMessage.id
                        ? {
                            ...msg,
                            id: data.assistantMessageId,
                            actions: pendingActions.length > 0 ? pendingActions : undefined,
                          }
                        : msg
                    )
                  );
                }
              }
            } catch {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        // Request was cancelled, ignore
        return;
      }
      console.error("Error sending message:", error);
      // Remove the placeholder messages on error
      setMessages((prev) =>
        prev.filter(
          (msg) =>
            msg.id !== tempUserMessage.id && msg.id !== tempAssistantMessage.id
        )
      );
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
    }
  }, [messages, isStreaming]);

  // Confirm and execute an action
  const confirmAction = useCallback(async (action: ChatAction) => {
    try {
      const response = await fetch("/api/chat/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!response.ok) {
        throw new Error("Failed to execute action");
      }

      const data = await response.json();
      const updatedAction = data.action as ChatAction;

      // Update the action in the message
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.actions) {
            return {
              ...msg,
              actions: msg.actions.map((a) =>
                a.id === action.id ? updatedAction : a
              ),
            };
          }
          return msg;
        })
      );
    } catch (error) {
      console.error("Error confirming action:", error);
      // Mark action as rejected on error
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.actions) {
            return {
              ...msg,
              actions: msg.actions.map((a) =>
                a.id === action.id
                  ? { ...a, status: "rejected" as const, result: { id: "", title: "", folder: "", success: false, error: "Failed to execute" } }
                  : a
              ),
            };
          }
          return msg;
        })
      );
    }
  }, []);

  // Reject an action
  const rejectAction = useCallback((action: ChatAction) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.actions) {
          return {
            ...msg,
            actions: msg.actions.map((a) =>
              a.id === action.id ? { ...a, status: "rejected" as const } : a
            ),
          };
        }
        return msg;
      })
    );
  }, []);

  const clearChat = useCallback(async () => {
    try {
      const response = await fetch("/api/chat", { method: "DELETE" });
      if (response.ok) {
        setMessages([]);
        setCurrentContext([]);
      }
    } catch (error) {
      console.error("Error clearing chat:", error);
    }
  }, []);

  return {
    messages,
    isLoading,
    isStreaming,
    currentContext,
    sendMessage,
    clearChat,
    loadHistory,
    confirmAction,
    rejectAction,
  };
}
