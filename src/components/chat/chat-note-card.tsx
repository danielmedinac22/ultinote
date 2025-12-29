"use client";

import { useRouter } from "next/navigation";
import { FileText, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FOLDER_MAP } from "@/lib/constants";
import type { FolderType } from "@/lib/constants";

interface ChatNoteCardProps {
  id: string;
  title: string;
  content: string;
  folder: string;
  similarity?: number;
  variant?: "compact" | "default";
}

export function ChatNoteCard({
  id,
  title,
  content,
  folder,
  similarity,
  variant = "default",
}: ChatNoteCardProps) {
  const router = useRouter();

  const folderInfo = FOLDER_MAP[folder as FolderType];
  const FolderIcon = folderInfo?.icon || FileText;

  // Get preview (first 100 chars of content, strip markdown)
  const preview = content
    .replace(/[#*_`~\[\]]/g, "")
    .replace(/\n+/g, " ")
    .slice(0, 100)
    .trim();

  const handleOpen = () => {
    router.push(`/${folder}/${id}`);
  };

  if (variant === "compact") {
    return (
      <button
        onClick={handleOpen}
        className="flex items-center gap-2 px-3 py-2 text-left text-sm bg-muted/50 hover:bg-muted rounded-lg transition-colors w-full"
      >
        <FolderIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="truncate flex-1">{title}</span>
        {similarity !== undefined && (
          <span
            className={cn(
              "text-[10px] px-1.5 py-0.5 rounded shrink-0",
              similarity > 0.7
                ? "bg-green-500/20 text-green-600 dark:text-green-400"
                : similarity > 0.5
                ? "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                : "bg-muted-foreground/20 text-muted-foreground"
            )}
          >
            {Math.round(similarity * 100)}%
          </span>
        )}
        <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
      </button>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden bg-card">
      <div className="px-3 py-2 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <FolderIcon className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium truncate flex-1">{title}</span>
          {similarity !== undefined && (
            <span
              className={cn(
                "text-[10px] px-1.5 py-0.5 rounded",
                similarity > 0.7
                  ? "bg-green-500/20 text-green-600 dark:text-green-400"
                  : similarity > 0.5
                  ? "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                  : "bg-muted-foreground/20 text-muted-foreground"
              )}
            >
              {Math.round(similarity * 100)}% relevante
            </span>
          )}
        </div>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-muted-foreground line-clamp-2">
          {preview}
          {content.length > 100 && "..."}
        </p>
      </div>
      <div className="px-3 py-2 border-t flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleOpen}
          className="h-7 text-xs"
        >
          <ExternalLink className="h-3 w-3 mr-1" />
          Abrir
        </Button>
      </div>
    </div>
  );
}
