#!/usr/bin/env tsx
/**
 * Script to re-chunk all existing notes with improved chunking strategy
 *
 * This script will:
 * - Delete all existing chunks
 * - Re-process all notes with the new token-based chunking (512 tokens, 100 token overlap)
 * - Add tags to all chunks (not just the first one)
 * - Add folder metadata to chunks
 * - Generate new embeddings for all chunks
 *
 * Usage:
 *   npm run rechunk-notes
 *   or
 *   npx tsx scripts/rechunk-notes.ts
 */

import { createClient } from "@supabase/supabase-js";
import { chunkNote, prepareForEmbedding } from "../src/lib/chunking";
import { generateEmbedding } from "../src/lib/openai";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("❌ Missing Supabase credentials in .env.local");
  console.error("Please ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set");
  process.exit(1);
}

if (!OPENAI_API_KEY) {
  console.error("❌ Missing OpenAI API key in .env.local");
  console.error("Please ensure OPENAI_API_KEY is set");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

interface Note {
  id: string;
  title: string;
  content: string | null;
  tags: string[] | null;
  folder: string;
}

async function rechunkAllNotes() {
  console.log("🚀 Starting re-chunking process...\n");

  // Fetch all notes (excluding system folder)
  console.log("📥 Fetching notes from database...");
  const { data: notes, error: fetchError } = await supabase
    .from("notes")
    .select("id, title, content, tags, folder")
    .neq("folder", "_system");

  if (fetchError) {
    console.error("❌ Error fetching notes:", fetchError);
    process.exit(1);
  }

  if (!notes || notes.length === 0) {
    console.log("ℹ️  No notes found to process");
    return;
  }

  console.log(`✅ Found ${notes.length} notes to process\n`);

  // Delete all existing chunks
  console.log("🗑️  Deleting all existing chunks...");
  const { error: deleteError } = await supabase
    .from("note_chunks")
    .delete()
    .neq("note_id", "00000000-0000-0000-0000-000000000000"); // Delete all

  if (deleteError) {
    console.error("❌ Error deleting chunks:", deleteError);
    process.exit(1);
  }
  console.log("✅ All existing chunks deleted\n");

  // Process each note
  const stats = {
    processed: 0,
    skipped: 0,
    errors: 0,
    totalChunks: 0,
  };

  for (let i = 0; i < notes.length; i++) {
    const note = notes[i] as Note;
    const progress = `[${i + 1}/${notes.length}]`;

    try {
      // Skip if no meaningful content
      if (!note.content || note.content.trim().length < 10) {
        console.log(`${progress} ⏭️  Skipping "${note.title}" (no content)`);
        stats.skipped++;
        continue;
      }

      console.log(`${progress} 🔄 Processing: "${note.title}"`);

      // Chunk the note content with new algorithm
      const chunks = chunkNote(
        note.title,
        note.content,
        note.tags || [],
        note.folder
      );

      console.log(`  📦 Generated ${chunks.length} chunks`);

      // Generate embeddings for each chunk and insert
      let insertedChunks = 0;
      for (const chunk of chunks) {
        try {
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
            console.error(`  ❌ Error inserting chunk ${chunk.index}:`, insertError.message);
          } else {
            insertedChunks++;
          }

          // Small delay to avoid rate limiting
          await new Promise((resolve) => setTimeout(resolve, 100));
        } catch (chunkError) {
          console.error(`  ❌ Error processing chunk ${chunk.index}:`, chunkError);
        }
      }

      // Update the note's main embedding (first chunk)
      if (chunks.length > 0) {
        const mainText = prepareForEmbedding(chunks[0].content);
        const mainEmbedding = await generateEmbedding(mainText);

        await supabase
          .from("notes")
          .update({ embedding: mainEmbedding })
          .eq("id", note.id);
      }

      console.log(`  ✅ Successfully inserted ${insertedChunks}/${chunks.length} chunks\n`);

      stats.processed++;
      stats.totalChunks += insertedChunks;
    } catch (error) {
      console.error(`${progress} ❌ Error processing note "${note.title}":`, error);
      stats.errors++;
    }
  }

  // Print summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 RE-CHUNKING SUMMARY");
  console.log("=".repeat(60));
  console.log(`Total notes:       ${notes.length}`);
  console.log(`✅ Processed:      ${stats.processed}`);
  console.log(`⏭️  Skipped:        ${stats.skipped}`);
  console.log(`❌ Errors:         ${stats.errors}`);
  console.log(`📦 Total chunks:   ${stats.totalChunks}`);
  console.log(`📈 Avg chunks/note: ${stats.processed > 0 ? (stats.totalChunks / stats.processed).toFixed(1) : 0}`);
  console.log("=".repeat(60) + "\n");

  if (stats.errors > 0) {
    console.log("⚠️  Some notes had errors. Please check the logs above.");
    process.exit(1);
  }

  console.log("🎉 Re-chunking completed successfully!");
}

// Run the script
rechunkAllNotes().catch((error) => {
  console.error("💥 Fatal error:", error);
  process.exit(1);
});
