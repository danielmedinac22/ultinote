import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/openai";
import { chunkNote, prepareForEmbedding } from "@/lib/chunking";

// POST: Sync all notes - regenerate embeddings and chunks
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // Check if force regeneration is requested
    const { searchParams } = new URL(request.url);
    const forceAll = searchParams.get("force") === "true";

    // Fetch notes (all if force, otherwise only those without chunks)
    const query = supabase
      .from("notes")
      .select("id, title, content, tags, folder")
      .neq("folder", "_system");

    if (!forceAll) {
      // Get notes that don't have chunks yet
      const { data: notesWithChunks } = await supabase
        .from("note_chunks")
        .select("note_id")
        .limit(1000);

      const noteIdsWithChunks = new Set(notesWithChunks?.map(c => c.note_id) || []);

      const { data: allNotes } = await query;
      const notesToProcess = allNotes?.filter(n => !noteIdsWithChunks.has(n.id)) || [];

      if (notesToProcess.length === 0) {
        return NextResponse.json({
          success: true,
          processed: 0,
          message: "All notes already have chunks. Use ?force=true to regenerate all."
        });
      }

      return await processNotes(supabase, notesToProcess);
    }

    const { data: notes, error: fetchError } = await query;

    if (fetchError) {
      console.error("Error fetching notes:", fetchError);
      return NextResponse.json(
        { error: "Failed to fetch notes" },
        { status: 500 }
      );
    }

    if (!notes || notes.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        message: "No notes to process"
      });
    }

    return await processNotes(supabase, notes);
  } catch (error) {
    console.error("Error in sync:", error);
    return NextResponse.json(
      { error: "Failed to sync embeddings" },
      { status: 500 }
    );
  }
}

async function processNotes(supabase: Awaited<ReturnType<typeof createClient>>, notes: Array<{
  id: string;
  title: string;
  content: string | null;
  tags: string[] | null;
  folder: string;
}>) {
  const results = {
    processed: 0,
    skipped: 0,
    errors: 0,
    totalChunks: 0,
  };

  for (const note of notes) {
    try {
      // Skip if no meaningful content
      if (!note.content || note.content.trim().length < 10) {
        results.skipped++;
        continue;
      }

      // Delete existing chunks for this note
      await supabase.from("note_chunks").delete().eq("note_id", note.id);

      // Chunk the note content
      const chunks = chunkNote(
        note.title,
        note.content,
        note.tags || [],
        note.folder
      );

      // Generate embeddings for each chunk and insert
      for (const chunk of chunks) {
        const textForEmbedding = prepareForEmbedding(chunk.content);
        const embedding = await generateEmbedding(textForEmbedding);

        const { error: insertError } = await supabase
          .from("note_chunks")
          .insert({
            note_id: note.id,
            chunk_index: chunk.index,
            content: chunk.content,
            heading: chunk.heading,
            embedding,
            metadata: chunk.metadata,
          });

        if (insertError) {
          console.error(`Error inserting chunk for note ${note.id}:`, insertError);
        } else {
          results.totalChunks++;
        }
      }

      // Also update the note's main embedding (first chunk)
      if (chunks.length > 0) {
        const mainText = prepareForEmbedding(chunks[0].content);
        const mainEmbedding = await generateEmbedding(mainText);

        await supabase
          .from("notes")
          .update({ embedding: mainEmbedding })
          .eq("id", note.id);
      }

      results.processed++;
      console.log(`Synced: ${note.title} (${chunks.length} chunks)`);

      // Small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Error processing note ${note.id}:`, error);
      results.errors++;
    }
  }

  return NextResponse.json({
    success: true,
    ...results,
    total: notes.length
  });
}
