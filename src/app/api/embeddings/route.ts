import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/openai";
import { chunkNote, prepareForEmbedding } from "@/lib/chunking";

// POST: Generate embeddings for a note using chunks
export async function POST(request: NextRequest) {
  try {
    const { noteId } = await request.json();

    if (!noteId) {
      return NextResponse.json(
        { error: "Note ID is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Fetch the note
    const { data: note, error: fetchError } = await supabase
      .from("notes")
      .select("id, title, content, tags, folder")
      .eq("id", noteId)
      .single();

    if (fetchError || !note) {
      console.error("Error fetching note:", fetchError);
      return NextResponse.json(
        { error: "Note not found" },
        { status: 404 }
      );
    }

    // Skip if no meaningful content
    const contentLength = (note.title?.length || 0) + (note.content?.length || 0);
    if (contentLength < 10) {
      return NextResponse.json({
        success: true,
        skipped: true,
        reason: "Content too short",
        chunksCreated: 0,
      });
    }

    // Delete existing chunks for this note
    await supabase.rpc("delete_note_chunks", { target_note_id: noteId });

    // Chunk the note content
    const chunks = chunkNote(note.title, note.content || "", note.tags || [], note.folder);

    if (chunks.length === 0) {
      return NextResponse.json({
        success: true,
        skipped: true,
        reason: "No chunks generated",
        chunksCreated: 0,
      });
    }

    // Generate embeddings for each chunk and insert
    const insertedChunks = [];
    for (const chunk of chunks) {
      try {
        // Prepare text for embedding (clean markdown)
        const textForEmbedding = prepareForEmbedding(chunk.content);

        // Generate embedding
        const embedding = await generateEmbedding(textForEmbedding);

        // Insert chunk with embedding
        const { data: insertedChunk, error: insertError } = await supabase
          .from("note_chunks")
          .insert({
            note_id: noteId,
            chunk_index: chunk.index,
            content: chunk.content,
            heading: chunk.heading,
            embedding,
            metadata: chunk.metadata,
          })
          .select("id")
          .single();

        if (insertError) {
          console.error(`Error inserting chunk ${chunk.index}:`, insertError);
        } else {
          insertedChunks.push(insertedChunk);
        }

        // Small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (chunkError) {
        console.error(`Error processing chunk ${chunk.index}:`, chunkError);
      }
    }

    // Also update the notes.embedding for backward compatibility
    // Use first chunk as representative embedding
    if (chunks.length > 0) {
      const firstChunkText = prepareForEmbedding(chunks[0].content);
      const noteEmbedding = await generateEmbedding(firstChunkText);
      await supabase.from("notes").update({ embedding: noteEmbedding }).eq("id", noteId);
    }

    return NextResponse.json({
      success: true,
      noteId,
      chunksCreated: insertedChunks.length,
      totalChunks: chunks.length,
    });
  } catch (error) {
    console.error("Error generating embeddings:", error);
    return NextResponse.json(
      { error: "Failed to generate embeddings" },
      { status: 500 }
    );
  }
}
