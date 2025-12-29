"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Settings,
  Save,
  Sparkles,
  Loader2,
  Check,
  X,
  Copy,
} from "lucide-react";

interface SystemContextEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SystemContextEditor({ open, onOpenChange }: SystemContextEditorProps) {
  const [content, setContent] = useState("");
  const [template, setTemplate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [hasChanges, setHasChanges] = useState(false);
  const [originalContent, setOriginalContent] = useState("");

  // Load context when dialog opens
  useEffect(() => {
    if (open) {
      loadContext();
    }
  }, [open]);

  const loadContext = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/system-context");
      if (response.ok) {
        const data = await response.json();
        setContent(data.content || "");
        setOriginalContent(data.content || "");
        setTemplate(data.template || "");
        setHasChanges(false);
      }
    } catch (error) {
      console.error("Error loading context:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    setHasChanges(value !== originalContent);
    setSaveStatus("idle");
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveStatus("idle");
    try {
      const response = await fetch("/api/system-context", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (response.ok) {
        setSaveStatus("saved");
        setOriginalContent(content);
        setHasChanges(false);
        setTimeout(() => setSaveStatus("idle"), 2000);
      } else {
        setSaveStatus("error");
      }
    } catch (error) {
      console.error("Error saving context:", error);
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleImprove = async () => {
    setIsImproving(true);
    try {
      const response = await fetch("/api/system-context/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentContext: content }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.improvedContext) {
          setContent(data.improvedContext);
          setHasChanges(true);
        }
      }
    } catch (error) {
      console.error("Error improving context:", error);
    } finally {
      setIsImproving(false);
    }
  };

  const handleUseTemplate = () => {
    setContent(template);
    setHasChanges(true);
  };

  const handleClose = () => {
    if (hasChanges) {
      if (confirm("Tienes cambios sin guardar. ¿Estás seguro de que quieres cerrar?")) {
        onOpenChange(false);
      }
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Mi Contexto
          </DialogTitle>
          <DialogDescription>
            Define tu contexto personal para que el asistente te entienda mejor.
            Este contexto se incluye en todas las conversaciones.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Editor */}
              <div className="flex-1 min-h-0">
                <Textarea
                  value={content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  placeholder="Escribe tu contexto personal aquí..."
                  className="h-full min-h-[300px] max-h-[400px] resize-none font-mono text-sm"
                  disabled={isImproving}
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="flex items-center gap-2">
                  {!content && template && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleUseTemplate}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Usar plantilla
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleImprove}
                    disabled={isImproving}
                  >
                    {isImproving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    {isImproving ? "Mejorando..." : "Mejorar con IA"}
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  {saveStatus === "saved" && (
                    <span className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                      <Check className="h-4 w-4" />
                      Guardado
                    </span>
                  )}
                  {saveStatus === "error" && (
                    <span className="text-sm text-destructive flex items-center gap-1">
                      <X className="h-4 w-4" />
                      Error
                    </span>
                  )}
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleSave}
                    disabled={isSaving || !hasChanges}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Guardar
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
