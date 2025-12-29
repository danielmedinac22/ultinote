import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type {
  ChatAction,
  CreateNoteParams,
  UpdateNoteParams,
  MoveNoteParams,
  NoteResult,
} from "@/types/chat";

// POST: Execute a chat action
export async function POST(request: NextRequest) {
  try {
    const { action } = (await request.json()) as { action: ChatAction };

    if (!action || !action.type || !action.params) {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    let result: NoteResult;

    switch (action.type) {
      case "create_note": {
        const params = action.params as CreateNoteParams;

        const { data, error } = await supabase
          .from("notes")
          .insert({
            title: params.title,
            content: params.content,
            folder: params.folder,
            tags: params.tags || [],
          })
          .select("id, title, folder")
          .single();

        if (error) {
          console.error("Error creating note:", error);
          result = {
            id: "",
            title: params.title,
            folder: params.folder,
            success: false,
            error: error.message,
          };
        } else {
          result = {
            id: data.id,
            title: data.title,
            folder: data.folder,
            success: true,
          };
        }
        break;
      }

      case "update_note": {
        const params = action.params as UpdateNoteParams;

        // Get existing note if appending
        let newContent = params.content;
        if (params.mode === "append") {
          const { data: existingNote } = await supabase
            .from("notes")
            .select("content, tags")
            .eq("id", params.noteId)
            .single();

          if (existingNote) {
            newContent = existingNote.content + "\n\n" + params.content;
          }
        }

        const updateData: { content: string; tags?: string[] } = {
          content: newContent,
        };

        // Merge tags if provided
        if (params.tags && params.tags.length > 0) {
          const { data: existingNote } = await supabase
            .from("notes")
            .select("tags")
            .eq("id", params.noteId)
            .single();

          const existingTags = existingNote?.tags || [];
          updateData.tags = Array.from(new Set([...existingTags, ...params.tags]));
        }

        const { data, error } = await supabase
          .from("notes")
          .update(updateData)
          .eq("id", params.noteId)
          .select("id, title, folder")
          .single();

        if (error) {
          console.error("Error updating note:", error);
          result = {
            id: params.noteId,
            title: "",
            folder: "",
            success: false,
            error: error.message,
          };
        } else {
          result = {
            id: data.id,
            title: data.title,
            folder: data.folder,
            success: true,
          };
        }
        break;
      }

      case "move_note": {
        const params = action.params as MoveNoteParams;

        const { data, error } = await supabase
          .from("notes")
          .update({ folder: params.targetFolder })
          .eq("id", params.noteId)
          .select("id, title, folder")
          .single();

        if (error) {
          console.error("Error moving note:", error);
          result = {
            id: params.noteId,
            title: "",
            folder: params.targetFolder,
            success: false,
            error: error.message,
          };
        } else {
          result = {
            id: data.id,
            title: data.title,
            folder: data.folder,
            success: true,
          };
        }
        break;
      }

      default:
        return NextResponse.json(
          { error: "Unknown action type" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      action: {
        ...action,
        status: result.success ? "completed" : "rejected",
        result,
      },
    });
  } catch (error) {
    console.error("Error executing action:", error);
    return NextResponse.json(
      { error: "Failed to execute action" },
      { status: 500 }
    );
  }
}
