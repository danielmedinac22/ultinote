"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Eye,
  Edit3,
  Columns,
  Trash2,
  Check,
  Loader2,
  FolderInput,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TagInput } from "./tag-input";
import { MarkdownPreview } from "./markdown-preview";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAutosave } from "@/hooks/use-autosave";
import { useUpdateNote, useDeleteNote } from "@/hooks/use-notes";
import { useNoteStore } from "@/stores/note-store";
import { FOLDERS, type FolderType } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Note } from "@/types";
import type { Extension } from "@codemirror/state";

// Dynamically import CodeMirror to avoid SSR issues
const CodeMirror = dynamic(
  () => import("@uiw/react-codemirror").then((mod) => mod.default),
  { ssr: false, loading: () => <div className="h-full animate-pulse bg-muted" /> }
);

// Import markdown extension separately
const markdownLang = import("@codemirror/lang-markdown").then((mod) => mod.markdown);
const languageData = import("@codemirror/language-data").then((mod) => mod.languages);

interface NoteEditorProps {
  note: Note;
}

export function NoteEditor({ note }: NoteEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState(note.tags);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [extensions, setExtensions] = useState<Extension[]>([]);

  const { previewMode, setPreviewMode } = useNoteStore();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();

  const { status } = useAutosave({
    noteId: note.id,
    content,
    title,
    enabled: true,
  });

  // Load CodeMirror extensions
  useState(() => {
    Promise.all([markdownLang, languageData]).then(([markdown, languages]) => {
      setExtensions([markdown({ codeLanguages: languages })]);
    });
  });

  const handleContentChange = useCallback((value: string) => {
    setContent(value);
  }, []);

  const handleTagsChange = useCallback(
    async (newTags: string[]) => {
      setTags(newTags);
      await updateNote.mutateAsync({ id: note.id, tags: newTags });

      // Regenerate embeddings and chunks after changing tags
      // Tags are included in chunks for better semantic search
      try {
        await fetch("/api/embeddings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noteId: note.id }),
        });
      } catch (error) {
        console.error("Failed to regenerate embeddings after tag change:", error);
      }
    },
    [note.id, updateNote]
  );

  const handleFolderChange = useCallback(
    async (folder: FolderType) => {
      await updateNote.mutateAsync({ id: note.id, folder });
      toast.success(`Moved to ${folder}`);

      // Regenerate embeddings and chunks after changing folder
      // Folder metadata is included in chunks for better filtering
      try {
        await fetch("/api/embeddings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noteId: note.id }),
        });
      } catch (error) {
        console.error("Failed to regenerate embeddings after folder change:", error);
      }

      router.push(`/${folder}/${note.id}`);
    },
    [note.id, updateNote, router]
  );

  const handleDelete = useCallback(async () => {
    try {
      await deleteNote.mutateAsync(note.id);
      toast.success("Note deleted");
      router.push(`/${note.folder}`);
    } catch {
      toast.error("Failed to delete note");
    }
  }, [note.id, note.folder, deleteNote, router]);

  const SaveStatus = () => {
    switch (status) {
      case "saving":
        return (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving...
          </span>
        );
      case "saved":
        return (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Check className="h-3 w-3" />
            Saved
          </span>
        );
      case "unsaved":
        return (
          <span className="text-xs text-muted-foreground">Unsaved changes</span>
        );
      case "error":
        return <span className="text-xs text-destructive">Save failed</span>;
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b pb-4">
        <div className="flex items-center gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            className="flex-1 border-0 bg-transparent text-xl font-semibold shadow-none focus-visible:ring-0"
          />
          <SaveStatus />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TagInput
            tags={tags}
            onChange={handleTagsChange}
            className="flex-1"
          />

          {/* Move to folder */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <FolderInput className="mr-2 h-4 w-4" />
                Move
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {FOLDERS.map((folder) => (
                <DropdownMenuItem
                  key={folder.id}
                  onClick={() => handleFolderChange(folder.id)}
                  disabled={folder.id === note.folder}
                >
                  <folder.icon className="mr-2 h-4 w-4" />
                  {folder.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* View mode toggle */}
          <div className="flex rounded-md border">
            <Button
              variant={previewMode === "editor" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setPreviewMode("editor")}
              className="rounded-r-none"
            >
              <Edit3 className="h-4 w-4" />
            </Button>
            <Button
              variant={previewMode === "split" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setPreviewMode("split")}
              className="rounded-none border-x"
            >
              <Columns className="h-4 w-4" />
            </Button>
            <Button
              variant={previewMode === "preview" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setPreviewMode("preview")}
              className="rounded-l-none"
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>

          {/* Delete */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Editor / Preview */}
      <div className="flex flex-1 gap-4 overflow-hidden pt-4">
        {/* Editor pane */}
        {previewMode !== "preview" && (
          <div
            className={cn(
              "h-full overflow-auto rounded-lg border min-w-0",
              previewMode === "split" ? "w-1/2" : "w-full"
            )}
          >
            <CodeMirror
              value={content}
              onChange={handleContentChange}
              extensions={extensions}
              placeholder="Start writing..."
              className="h-full"
              basicSetup={{
                lineNumbers: false,
                foldGutter: false,
                highlightActiveLine: false,
              }}
            />
          </div>
        )}

        {/* Preview pane */}
        {previewMode !== "editor" && (
          <div
            className={cn(
              "h-full overflow-auto rounded-lg border p-4 min-w-0",
              previewMode === "split" ? "w-1/2" : "w-full"
            )}
          >
            <MarkdownPreview content={content} />
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete note</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{note.title}&quot;? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
