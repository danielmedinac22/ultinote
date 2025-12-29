"use client";

import Link from "next/link";
import { FOLDERS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface FolderTreeProps {
  currentPath: string;
}

export function FolderTree({ currentPath }: FolderTreeProps) {
  return (
    <div className="space-y-0.5">
      <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
        Folders
      </p>
      {FOLDERS.map((folder) => {
        const Icon = folder.icon;
        const isActive =
          currentPath === `/${folder.id}` ||
          currentPath.startsWith(`/${folder.id}/`);

        return (
          <Link
            key={folder.id}
            href={`/${folder.id}`}
            className={cn(
              "group relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-all duration-150",
              isActive
                ? "bg-muted/70 text-foreground font-medium"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            {isActive && (
              <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-chat-accent" />
            )}
            <Icon className={cn("h-4 w-4 shrink-0 transition-transform duration-150", !isActive && "group-hover:scale-105")} />
            <span className="truncate">{folder.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
