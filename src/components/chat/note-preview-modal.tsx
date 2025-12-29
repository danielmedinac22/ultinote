"use client";

import { FileText, Folder, Tag, Pencil, Check, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { renderMarkdown } from "@/lib/markdown";
import { FOLDER_MAP } from "@/lib/constants";
import type { ChatAction, CreateNoteParams } from "@/types/chat";
import type { FolderType } from "@/lib/constants";

interface NotePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: ChatAction;
  onConfirm: () => void;
  onEdit: () => void;
  onCancel: () => void;
}

export function NotePreviewModal({
  open,
  onOpenChange,
  action,
  onConfirm,
  onEdit,
  onCancel,
}: NotePreviewModalProps) {
  const params = action.params as CreateNoteParams;
  const folderInfo = FOLDER_MAP[params.folder as FolderType];
  const FolderIcon = folderInfo?.icon || Folder;

  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  const handleEdit = () => {
    onEdit();
    onOpenChange(false);
  };

  const handleCancel = () => {
    onCancel();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-border/50 shrink-0">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-chat-accent/10 border border-chat-accent/20 shrink-0">
              <FileText className="h-5 w-5 text-chat-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-lg font-semibold tracking-tight truncate">
                {params.title}
              </DialogTitle>
              <DialogDescription className="flex items-center gap-3 mt-1">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <FolderIcon className="h-3.5 w-3.5" />
                  <span className="text-xs">{folderInfo?.label || params.folder}</span>
                </span>
                {params.tags && params.tags.length > 0 && (
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Tag className="h-3.5 w-3.5" />
                    <span className="text-xs">{params.tags.join(", ")}</span>
                  </span>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
          <div
            className="prose-note text-sm leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: renderMarkdown(params.content),
            }}
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border/50 shrink-0 bg-muted/30">
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              onClick={handleCancel}
              className="text-muted-foreground"
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleEdit}
              >
                <Pencil className="h-4 w-4 mr-2" />
                Editar
              </Button>
              <Button
                variant="chat"
                onClick={handleConfirm}
              >
                <Check className="h-4 w-4 mr-2" />
                Crear Nota
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
