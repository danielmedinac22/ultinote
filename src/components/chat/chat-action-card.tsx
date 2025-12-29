"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FOLDER_MAP } from "@/lib/constants";
import type {
  ChatAction,
  CreateNoteParams,
  UpdateNoteParams,
  MoveNoteParams,
} from "@/types/chat";
import {
  FilePlus,
  FileEdit,
  FolderInput,
  Check,
  X,
  Loader2,
  ExternalLink,
  Eye,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { NotePreviewModal } from "./note-preview-modal";

interface ChatActionCardProps {
  action: ChatAction;
  onConfirm: (action: ChatAction) => Promise<void>;
  onReject: (action: ChatAction) => void;
  onRequestEdit?: (title: string) => void;
}

export function ChatActionCard({ action, onConfirm, onReject, onRequestEdit }: ChatActionCardProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const router = useRouter();

  const handleConfirm = async () => {
    setIsExecuting(true);
    try {
      await onConfirm(action);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleEdit = () => {
    if (action.type === "create_note" && onRequestEdit) {
      const params = action.params as CreateNoteParams;
      onRequestEdit(params.title);
    }
  };

  const getIcon = () => {
    switch (action.type) {
      case "create_note":
        return <FilePlus className="h-4 w-4" />;
      case "update_note":
        return <FileEdit className="h-4 w-4" />;
      case "move_note":
        return <FolderInput className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getTitle = () => {
    switch (action.type) {
      case "create_note":
        return "Create Note";
      case "update_note":
        return "Update Note";
      case "move_note":
        return "Move Note";
      default:
        return "Action";
    }
  };

  const renderContent = () => {
    switch (action.type) {
      case "create_note": {
        const params = action.params as CreateNoteParams;
        const folder = FOLDER_MAP[params.folder];
        return (
          <>
            <div className="space-y-1">
              <div className="font-medium">{params.title}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {folder && (
                  <span className="flex items-center gap-1">
                    <folder.icon className="h-3 w-3" />
                    {folder.label}
                  </span>
                )}
                {params.tags && params.tags.length > 0 && (
                  <span className="flex items-center gap-1">
                    {params.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-muted px-2 py-0.5"
                      >
                        {tag}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            </div>
            <div className="mt-2 rounded-md bg-muted/50 p-2 text-xs max-h-32 overflow-y-auto">
              <pre className="whitespace-pre-wrap font-mono">
                {params.content.slice(0, 300)}
                {params.content.length > 300 && "..."}
              </pre>
            </div>
          </>
        );
      }

      case "update_note": {
        const params = action.params as UpdateNoteParams;
        return (
          <>
            <div className="space-y-1">
              <div className="font-medium">
                {params.mode === "append" ? "Append to note" : "Replace content"}
              </div>
              <div className="text-xs text-muted-foreground">
                Note ID: {params.noteId.slice(0, 8)}...
              </div>
            </div>
            <div className="mt-2 rounded-md bg-muted/50 p-2 text-xs max-h-32 overflow-y-auto">
              <pre className="whitespace-pre-wrap font-mono">
                {params.content.slice(0, 300)}
                {params.content.length > 300 && "..."}
              </pre>
            </div>
          </>
        );
      }

      case "move_note": {
        const params = action.params as MoveNoteParams;
        const targetFolder = FOLDER_MAP[params.targetFolder];
        return (
          <div className="space-y-1">
            <div className="font-medium">Move note to folder</div>
            <div className="flex items-center gap-2 text-sm">
              {targetFolder && (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <targetFolder.icon className="h-4 w-4" />
                  {targetFolder.label}
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              Note ID: {params.noteId.slice(0, 8)}...
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const renderResult = () => {
    if (!action.result) return null;

    const result = action.result;
    if ("success" in result) {
      if (result.success) {
        return (
          <div className="flex items-center justify-between gap-2 text-sm text-green-600 dark:text-green-400">
            <span className="flex items-center gap-1">
              <Check className="h-4 w-4" />
              {action.type === "create_note" && "Note created"}
              {action.type === "update_note" && "Note updated"}
              {action.type === "move_note" && "Note moved"}
            </span>
            {action.type === "create_note" && result.id && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => router.push(`/${result.folder}/${result.id}`)}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Open
              </Button>
            )}
          </div>
        );
      } else {
        return (
          <div className="text-sm text-destructive flex items-center gap-1">
            <X className="h-4 w-4" />
            Failed: {result.error || "Unknown error"}
          </div>
        );
      }
    }
    return null;
  };

  const isCompleted = action.status === "completed";
  const isRejected = action.status === "rejected";
  const isPending = action.status === "pending";

  return (
    <div
      className={cn(
        "rounded-lg border p-3 mt-2",
        isCompleted && "border-green-500/30 bg-green-500/5",
        isRejected && "border-destructive/30 bg-destructive/5",
        isPending && "border-primary/30 bg-primary/5"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 text-sm font-medium mb-2">
        {getIcon()}
        {getTitle()}
        {isCompleted && (
          <span className="ml-auto text-xs text-green-600 dark:text-green-400">
            Completed
          </span>
        )}
        {isRejected && (
          <span className="ml-auto text-xs text-destructive">Cancelled</span>
        )}
      </div>

      {/* Content */}
      {renderContent()}

      {/* Result */}
      {(isCompleted || isRejected) && (
        <div className="mt-3 pt-2 border-t">{renderResult()}</div>
      )}

      {/* Actions */}
      {isPending && !isExecuting && (
        <div className="flex items-center justify-end gap-2 mt-3 pt-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onReject(action)}
            className="h-7 text-xs"
          >
            <X className="h-3 w-3 mr-1" />
            Cancel
          </Button>
          {action.type === "create_note" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen(true)}
              className="h-7 text-xs"
            >
              <Eye className="h-3 w-3 mr-1" />
              Preview
            </Button>
          )}
          <Button
            variant="default"
            size="sm"
            onClick={handleConfirm}
            className="h-7 text-xs"
          >
            <Check className="h-3 w-3 mr-1" />
            Confirm
          </Button>
        </div>
      )}

      {/* Loading state */}
      {isExecuting && (
        <div className="flex items-center justify-center gap-2 mt-3 pt-2 border-t text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Executing...
        </div>
      )}

      {/* Preview Modal for create_note */}
      {action.type === "create_note" && (
        <NotePreviewModal
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          action={action}
          onConfirm={handleConfirm}
          onEdit={handleEdit}
          onCancel={() => onReject(action)}
        />
      )}
    </div>
  );
}
