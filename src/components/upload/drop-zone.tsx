"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import type { FolderType } from "@/lib/constants";

interface DropZoneProps {
  folder: FolderType;
  className?: string;
}

interface UploadResult {
  filename: string;
  success: boolean;
  noteId?: string;
  error?: string;
}

export function DropZone({ folder, className }: DropZoneProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const queryClient = useQueryClient();

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setIsUploading(true);
      setResults([]);

      const formData = new FormData();
      acceptedFiles.forEach((file) => {
        formData.append("files", file);
      });
      formData.append("folder", folder);

      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Upload failed");
        }

        setResults(data.results);

        const successCount = data.results.filter(
          (r: UploadResult) => r.success
        ).length;
        const failCount = data.results.filter(
          (r: UploadResult) => !r.success
        ).length;

        if (successCount > 0) {
          toast.success(
            `Uploaded ${successCount} file${successCount !== 1 ? "s" : ""}`
          );
          queryClient.invalidateQueries({ queryKey: ["notes"] });
        }

        if (failCount > 0) {
          toast.error(`${failCount} file${failCount !== 1 ? "s" : ""} failed`);
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Upload failed"
        );
      } finally {
        setIsUploading(false);
      }
    },
    [folder, queryClient]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/markdown": [".md", ".markdown"],
    },
    disabled: isUploading,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors",
        isDragActive
          ? "border-primary bg-primary/5"
          : "border-muted-foreground/25 hover:border-primary/50",
        isUploading && "pointer-events-none opacity-50",
        className
      )}
    >
      <input {...getInputProps()} />

      {isUploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Uploading...</p>
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-2">
          {results.map((result, i) => (
            <div
              key={i}
              className="flex items-center justify-center gap-2 text-sm"
            >
              {result.success ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
              <span
                className={
                  result.success ? "text-foreground" : "text-destructive"
                }
              >
                {result.filename}
              </span>
            </div>
          ))}
          <p className="mt-4 text-xs text-muted-foreground">
            Drop more files to upload
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          {isDragActive ? (
            <>
              <FileText className="h-10 w-10 text-primary" />
              <p className="text-sm font-medium">Drop markdown files here</p>
            </>
          ) : (
            <>
              <Upload className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-medium">
                Drag & drop markdown files here
              </p>
              <p className="text-xs text-muted-foreground">
                or click to browse
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
