-- Migration: Add note chunks for semantic search
-- This enables chunking of notes for more precise embedding-based search

-- Create note_chunks table
CREATE TABLE IF NOT EXISTS note_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL,
  content TEXT NOT NULL,
  heading TEXT, -- Section heading if applicable
  embedding vector(1536),
  metadata JSONB DEFAULT '{}', -- {word_count, position, type}
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(note_id, chunk_index)
);

-- Create index for fast embedding search
-- Using lists = 100 for better performance with larger datasets
CREATE INDEX IF NOT EXISTS idx_note_chunks_embedding
ON note_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create index for note lookups
CREATE INDEX IF NOT EXISTS idx_note_chunks_note_id
ON note_chunks(note_id);

-- Function to search note chunks by embedding similarity
CREATE OR REPLACE FUNCTION match_note_chunks(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 10
)
RETURNS TABLE (
  chunk_id UUID,
  note_id UUID,
  note_title TEXT,
  chunk_content TEXT,
  chunk_heading TEXT,
  folder folder_type,
  similarity float,
  chunk_metadata JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    nc.id as chunk_id,
    nc.note_id,
    n.title as note_title,
    nc.content as chunk_content,
    nc.heading as chunk_heading,
    n.folder,
    1 - (nc.embedding <=> query_embedding) as similarity,
    nc.metadata as chunk_metadata
  FROM note_chunks nc
  JOIN notes n ON nc.note_id = n.id
  WHERE nc.embedding IS NOT NULL
    AND 1 - (nc.embedding <=> query_embedding) > match_threshold
  ORDER BY nc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Function to delete all chunks for a note (used before re-chunking)
CREATE OR REPLACE FUNCTION delete_note_chunks(target_note_id UUID)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM note_chunks WHERE note_id = target_note_id;
END;
$$;

-- Optional: Remove embedding column from notes table if migrating completely
-- We'll keep it for now as a fallback
-- ALTER TABLE notes DROP COLUMN IF EXISTS embedding;

COMMENT ON TABLE note_chunks IS 'Stores chunked sections of notes with their embeddings for semantic search';
COMMENT ON COLUMN note_chunks.chunk_index IS 'Order of chunk within the note (0-indexed)';
COMMENT ON COLUMN note_chunks.heading IS 'Section heading if this chunk is under a markdown header';
COMMENT ON COLUMN note_chunks.metadata IS 'Additional metadata like word_count, position in document';
