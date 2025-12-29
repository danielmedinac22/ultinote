"use client";

import { Search, FilePlus, FileText, Link2, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickAction {
  icon: React.ElementType;
  label: string;
  command: string;
  color?: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    icon: Search,
    label: "Buscar",
    command: "Busca mis notas sobre ",
  },
  {
    icon: FilePlus,
    label: "Crear",
    command: "Crea una nota sobre ",
  },
  {
    icon: FileText,
    label: "Resumir",
    command: "Resume lo que tengo sobre ",
  },
  {
    icon: Link2,
    label: "Conectar",
    command: "Encuentra conexiones entre ",
  },
  {
    icon: Lightbulb,
    label: "Ideas",
    command: "Sugiere ideas sobre ",
  },
];

interface QuickActionsProps {
  onActionClick: (command: string) => void;
  disabled?: boolean;
}

export function QuickActions({ onActionClick, disabled }: QuickActionsProps) {
  return (
    <div className="flex gap-2 pt-3 overflow-x-auto scrollbar-hide">
      {QUICK_ACTIONS.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.label}
            onClick={() => onActionClick(action.command)}
            disabled={disabled}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              "text-xs font-medium whitespace-nowrap",
              "bg-muted/50 border border-border/50",
              "text-muted-foreground",
              "transition-all duration-150 ease-out",
              "hover:bg-chat-accent/10 hover:border-chat-accent/30 hover:text-chat-accent hover:-translate-y-px",
              "active:scale-95 active:translate-y-0",
              "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-muted/50 disabled:hover:translate-y-0"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {action.label}
          </button>
        );
      })}
    </div>
  );
}
