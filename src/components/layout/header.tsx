"use client";

import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, MessageSquare } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useNoteStore } from "@/stores/note-store";
import { FOLDER_MAP, type FolderType } from "@/lib/constants";

export function Header() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { toggleSidebar } = useNoteStore();

  // Extract folder from path
  const folderSlug = pathname.split("/")[1] as FolderType;
  const folder = FOLDER_MAP[folderSlug];
  const isChat = pathname === "/chat";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border/50 bg-background/80 px-4 backdrop-blur-md">
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden text-muted-foreground"
        onClick={toggleSidebar}
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Toggle menu</span>
      </Button>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2.5">
        {isChat ? (
          <>
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-chat-accent/10">
              <MessageSquare className="h-3.5 w-3.5 text-chat-accent" />
            </div>
            <h1 className="text-base font-semibold tracking-tight">AI Assistant</h1>
          </>
        ) : folder ? (
          <>
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-muted/70">
              <folder.icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <h1 className="text-base font-semibold tracking-tight">{folder.label}</h1>
          </>
        ) : null}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Theme toggle */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="relative text-muted-foreground hover:text-foreground"
      >
        <Sun className="h-4 w-4 rotate-0 scale-100 transition-all duration-300 dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all duration-300 dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Toggle theme</span>
      </Button>
    </header>
  );
}
