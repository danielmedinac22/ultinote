"use client";

import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { CommandPalette } from "@/components/command-palette";

export function KeyboardHandler() {
  useKeyboardShortcuts();
  return <CommandPalette />;
}
