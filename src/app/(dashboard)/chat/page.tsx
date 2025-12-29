"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { MessageSquare, Trash2, Settings, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChat } from "@/hooks/use-chat";
import { ChatMessage } from "@/components/chat/chat-message";
import { ChatInput } from "@/components/chat/chat-input";
import { ChatContext } from "@/components/chat/chat-context";
import { QuickActions } from "@/components/chat/quick-actions";
import { SystemContextEditor } from "@/components/chat/system-context-editor";

export default function ChatPage() {
  const [inputValue, setInputValue] = useState("");
  const [contextEditorOpen, setContextEditorOpen] = useState(false);
  const {
    messages,
    isLoading,
    isStreaming,
    currentContext,
    sendMessage,
    clearChat,
    confirmAction,
    rejectAction,
  } = useChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleQuickAction = useCallback((command: string) => {
    setInputValue(command);
  }, []);

  const handleRequestEdit = useCallback((title: string) => {
    setInputValue(`Edita la nota "${title}": `);
  }, []);

  const handleSend = useCallback(
    (message: string) => {
      sendMessage(message);
      setInputValue("");
    },
    [sendMessage]
  );

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem-2rem)] max-w-4xl mx-auto animate-fade-in">
      {/* Page Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-chat-accent/10 border border-chat-accent/20">
            <Brain className="h-5 w-5 text-chat-accent" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">AI Assistant</h1>
            <p className="text-sm text-muted-foreground/70">
              Tu asistente de conocimiento personal
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setContextEditorOpen(true)}
            className="text-muted-foreground"
          >
            <Settings className="h-4 w-4 mr-2" />
            Mi Contexto
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearChat}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Limpiar
          </Button>
        </div>
      </div>

      {/* Context indicator */}
      <ChatContext
        context={currentContext}
        onOpenSettings={() => setContextEditorOpen(true)}
      />

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-chat-accent/10 border border-chat-accent/20 flex items-center justify-center mb-6">
              <MessageSquare className="h-8 w-8 text-chat-accent" />
            </div>
            <h3 className="font-semibold text-lg text-foreground mb-2 tracking-tight">
              Tu asistente de conocimiento
            </h3>
            <p className="text-sm text-muted-foreground/70 max-w-md leading-relaxed">
              Pregunta sobre tus notas, busca informacion, crea nuevo
              contenido o encuentra conexiones en tu segundo cerebro.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {messages.map((message, index) => (
              <ChatMessage
                key={message.id}
                message={message}
                context={
                  message.role === "assistant" && index > 0
                    ? currentContext
                    : undefined
                }
                onConfirmAction={confirmAction}
                onRejectAction={rejectAction}
                onRequestEdit={handleRequestEdit}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <QuickActions
        onActionClick={handleQuickAction}
        disabled={isLoading || isStreaming}
      />

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        disabled={isLoading || isStreaming}
        value={inputValue}
        onChange={setInputValue}
      />

      {/* System Context Editor Modal */}
      <SystemContextEditor
        open={contextEditorOpen}
        onOpenChange={setContextEditorOpen}
      />
    </div>
  );
}
