"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Search, Brain, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FolderTree } from "./folder-tree";
import { useNoteStore } from "@/stores/note-store";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setCommandPaletteOpen } = useNoteStore();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border/50 bg-card/50 backdrop-blur-sm transition-transform duration-300 ease-out-expo lg:static lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-border/50 px-4">
        <Link href="/inbox" className="flex items-center gap-2.5 font-semibold tracking-tight transition-colors hover:text-chat-accent">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-chat-accent/10">
            <Brain className="h-4 w-4 text-chat-accent" />
          </div>
          <span>UltiNote</span>
        </Link>
      </div>

      {/* Search */}
      <div className="p-3">
        <Button
          variant="outline"
          className="w-full justify-start gap-2 text-muted-foreground border-border/50 bg-background/50"
          onClick={() => setCommandPaletteOpen(true)}
        >
          <Search className="h-4 w-4" />
          <span className="text-muted-foreground/70">Search...</span>
          <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-border/50 bg-muted/50 px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            <span className="text-xs">⌘</span>K
          </kbd>
        </Button>
      </div>

      {/* AI Assistant */}
      <div className="px-3 pb-2">
        <Link
          href="/chat"
          className={cn(
            "group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-all duration-150",
            pathname === "/chat"
              ? "bg-chat-accent/10 text-chat-accent"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          )}
        >
          {pathname === "/chat" && (
            <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-chat-accent" />
          )}
          <MessageSquare className={cn("h-4 w-4 transition-transform duration-150", pathname === "/chat" ? "" : "group-hover:scale-105")} />
          AI Assistant
        </Link>
      </div>

      {/* Folders */}
      <nav className="flex-1 overflow-y-auto px-3">
        <FolderTree currentPath={pathname} />
      </nav>

      {/* New Note Button */}
      <div className="border-t border-border/50 p-3">
        <Button asChild variant="chat" className="w-full gap-2">
          <Link href="/inbox/new">
            <Plus className="h-4 w-4" />
            New Note
          </Link>
        </Button>
      </div>
    </aside>
  );
}
