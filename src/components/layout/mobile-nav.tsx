"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Inbox, StickyNote, Search, Plus, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNoteStore } from "@/stores/note-store";

const MOBILE_NAV_ITEMS = [
  { id: "inbox", label: "Inbox", icon: Inbox, href: "/inbox" },
  { id: "notes", label: "Notes", icon: StickyNote, href: "/notes" },
  { id: "new", label: "New", icon: Plus, href: "/inbox/new", isAction: true },
  { id: "search", label: "Search", icon: Search, href: "/search" },
  { id: "chat", label: "Chat", icon: MessageSquare, href: "/chat" },
] as const;

export function MobileNav() {
  const pathname = usePathname();
  const { setCommandPaletteOpen } = useNoteStore();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/50 bg-background/80 backdrop-blur-md lg:hidden">
      <div className="flex h-16 items-center justify-around px-2">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isChat = item.id === "chat";

          if (item.id === "search") {
            return (
              <button
                key={item.id}
                onClick={() => setCommandPaletteOpen(true)}
                className="flex flex-col items-center justify-center gap-1 text-muted-foreground/70 transition-colors active:scale-95"
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          }

          const isActionItem = item.id === "new";

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95",
                isActionItem
                  ? "rounded-full bg-chat-accent p-3 text-white -mt-4 shadow-lg shadow-chat-accent/20"
                  : isActive
                    ? isChat ? "text-chat-accent" : "text-foreground"
                    : "text-muted-foreground/70"
              )}
            >
              <Icon className={cn("h-5 w-5", isActionItem && "h-6 w-6")} />
              {!isActionItem && (
                <span className="text-[10px] font-medium">{item.label}</span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
