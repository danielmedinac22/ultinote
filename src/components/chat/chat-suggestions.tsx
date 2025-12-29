"use client";

import { Search, FileText, Link2, Sparkles, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatSuggestionsProps {
  onSuggestionClick: (text: string) => void;
  hasMessages: boolean;
}

interface Suggestion {
  label: string;
  prompt: string;
  icon: React.ElementType;
}

const INITIAL_SUGGESTIONS: Suggestion[] = [
  {
    label: "Buscar notas",
    prompt: "Busca mis notas sobre ",
    icon: Search,
  },
  {
    label: "Resumir tema",
    prompt: "Resume lo que tengo escrito sobre ",
    icon: FileText,
  },
  {
    label: "Crear nota",
    prompt: "Crea una nueva nota sobre ",
    icon: Sparkles,
  },
  {
    label: "Encontrar conexiones",
    prompt: "Encuentra conexiones entre mis notas sobre ",
    icon: Link2,
  },
];

const CONTEXTUAL_SUGGESTIONS: Suggestion[] = [
  {
    label: "Ampliar",
    prompt: "Amplía la información anterior con más detalles",
    icon: Sparkles,
  },
  {
    label: "Crear nota",
    prompt: "Crea una nota con esa información",
    icon: FileText,
  },
  {
    label: "Buscar relacionados",
    prompt: "Busca notas relacionadas con lo que mencionaste",
    icon: Search,
  },
  {
    label: "Ideas",
    prompt: "Sugiere ideas basadas en mis notas sobre este tema",
    icon: Lightbulb,
  },
];

export function ChatSuggestions({
  onSuggestionClick,
  hasMessages,
}: ChatSuggestionsProps) {
  const suggestions = hasMessages ? CONTEXTUAL_SUGGESTIONS : INITIAL_SUGGESTIONS;

  return (
    <div className="px-4 py-3 border-t bg-muted/20">
      <p className="text-[11px] text-muted-foreground mb-2">
        {hasMessages ? "Acciones rápidas:" : "Sugerencias para comenzar:"}
      </p>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => {
          const Icon = suggestion.icon;
          return (
            <Button
              key={suggestion.label}
              variant="outline"
              size="sm"
              onClick={() => onSuggestionClick(suggestion.prompt)}
              className="h-7 text-xs gap-1.5"
            >
              <Icon className="h-3 w-3" />
              {suggestion.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
