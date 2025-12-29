-- Migration: Add embeddings support for AI chat
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column to notes
ALTER TABLE notes ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- Create index for fast similarity search
-- Note: ivfflat requires at least some rows to build, so we use a smaller lists value
CREATE INDEX IF NOT EXISTS idx_notes_embedding
ON notes USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 10);

-- Create chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  context_note_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on chat_messages (allow all for single-user)
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on chat_messages"
ON chat_messages FOR ALL
USING (true)
WITH CHECK (true);

-- Function for semantic search
CREATE OR REPLACE FUNCTION match_notes(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  folder folder_type,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    notes.id,
    notes.title,
    notes.content,
    notes.folder,
    1 - (notes.embedding <=> query_embedding) as similarity
  FROM notes
  WHERE notes.embedding IS NOT NULL
    AND 1 - (notes.embedding <=> query_embedding) > match_threshold
  ORDER BY notes.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
