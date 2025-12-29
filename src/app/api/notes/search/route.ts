import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST /api/notes/search - Full-text search
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const { query, folder, tags, dateFrom, dateTo, limit = 50 } = body;

    // Use the search_notes function we created in the migration
    const { data, error } = await supabase.rpc("search_notes", {
      search_query: query || null,
      folder_filter: folder || null,
      tag_filter: tags && tags.length > 0 ? tags : null,
      date_from: dateFrom || null,
      date_to: dateTo || null,
      result_limit: limit,
    });

    if (error) {
      console.error("Error searching notes:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in POST /api/notes/search:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
