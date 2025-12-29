import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { NoteInsert } from "@/types";

// GET /api/notes - List all notes with optional filters
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);

    const folder = searchParams.get("folder");
    const tags = searchParams.get("tags")?.split(",").filter(Boolean);
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    let query = supabase
      .from("notes")
      .select("id, title, content, folder, tags, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (folder) {
      query = query.eq("folder", folder);
    }

    if (tags && tags.length > 0) {
      query = query.overlaps("tags", tags);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching notes:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in GET /api/notes:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/notes - Create a new note
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body: NoteInsert = await request.json();

    const { data, error } = await supabase
      .from("notes")
      .insert({
        title: body.title || "Untitled",
        content: body.content || "",
        folder: body.folder || "inbox",
        tags: body.tags || [],
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating note:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Generate embeddings and chunks in background (don't await)
    // Only if note has meaningful content
    const contentLength = (data.title?.length || 0) + (data.content?.length || 0);
    if (contentLength >= 10) {
      fetch(`${request.nextUrl.origin}/api/embeddings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId: data.id }),
      }).catch((err) => {
        console.error("Background embedding generation failed:", err);
      });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/notes:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
