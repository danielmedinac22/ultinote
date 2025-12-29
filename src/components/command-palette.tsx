"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search, Moon, Sun, Laptop, MessageSquare } from "lucide-react";
import { useTheme } from "next-themes";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useNoteStore } from "@/stores/note-store";
import { useSearch } from "@/hooks/use-search";
import { FOLDERS } from "@/lib/constants";
import { formatRelativeDate } from "@/lib/utils";

export function CommandPalette() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { commandPaletteOpen, setCommandPaletteOpen } = useNoteStore();
  const { query, setQuery, results, isLoading } = useSearch();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSelect = (callback: () => void) => {
    setCommandPaletteOpen(false);
    setQuery("");
    callback();
  };

  return (
    <CommandDialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <CommandInput
        placeholder="Search notes or type a command..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {isLoading ? "Searching..." : "No results found."}
        </CommandEmpty>

        {/* Search Results */}
        {results.length > 0 && (
          <CommandGroup heading="Notes">
            {results.slice(0, 5).map((note) => (
              <CommandItem
                key={note.id}
                value={`note-${note.id}`}
                onSelect={() =>
                  handleSelect(() => router.push(`/${note.folder}/${note.id}`))
                }
              >
                <FileText className="mr-2 h-4 w-4" />
                <div className="flex flex-1 flex-col">
                  <span>{note.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {note.folder} • {formatRelativeDate(note.updated_at)}
                  </span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Quick Actions */}
        <CommandGroup heading="Actions">
          <CommandItem
            onSelect={() => handleSelect(() => router.push("/chat"))}
          >
            <MessageSquare className="mr-2 h-4 w-4" />
            <span>AI Assistant</span>
            <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
              <span className="text-xs">⇧</span>⌘C
            </kbd>
          </CommandItem>
          <CommandItem
            onSelect={() => handleSelect(() => router.push("/inbox/new"))}
          >
            <Plus className="mr-2 h-4 w-4" />
            <span>New Note</span>
          </CommandItem>
          <CommandItem
            onSelect={() => handleSelect(() => router.push("/search"))}
          >
            <Search className="mr-2 h-4 w-4" />
            <span>Advanced Search</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {/* Navigation */}
        <CommandGroup heading="Go to">
          {FOLDERS.map((folder) => (
            <CommandItem
              key={folder.id}
              value={`folder-${folder.id}`}
              onSelect={() =>
                handleSelect(() => router.push(`/${folder.id}`))
              }
            >
              <folder.icon className="mr-2 h-4 w-4" />
              <span>{folder.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {/* Theme */}
        {mounted && (
          <CommandGroup heading="Theme">
            <CommandItem
              onSelect={() => handleSelect(() => setTheme("light"))}
            >
              <Sun className="mr-2 h-4 w-4" />
              <span>Light</span>
              {theme === "light" && (
                <span className="ml-auto text-xs text-muted-foreground">
                  Active
                </span>
              )}
            </CommandItem>
            <CommandItem
              onSelect={() => handleSelect(() => setTheme("dark"))}
            >
              <Moon className="mr-2 h-4 w-4" />
              <span>Dark</span>
              {theme === "dark" && (
                <span className="ml-auto text-xs text-muted-foreground">
                  Active
                </span>
              )}
            </CommandItem>
            <CommandItem
              onSelect={() => handleSelect(() => setTheme("system"))}
            >
              <Laptop className="mr-2 h-4 w-4" />
              <span>System</span>
              {theme === "system" && (
                <span className="ml-auto text-xs text-muted-foreground">
                  Active
                </span>
              )}
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
