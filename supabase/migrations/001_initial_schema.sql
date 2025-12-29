-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
-- Note: vector extension may need to be enabled separately in Supabase dashboard

-- Create enum for folder types
CREATE TYPE folder_type AS ENUM (
  'inbox',
  'notes',
  'meetings',
  'decisions',
  'thinking',
  'sources',
  'outputs',
  'prompts',
  'projects'
);

-- Main notes table
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL DEFAULT 'Untitled',
  content TEXT NOT NULL DEFAULT '',
  folder folder_type NOT NULL DEFAULT 'inbox',
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Full-text search vector (updated via trigger)
  search_vector TSVECTOR
);

-- Indexes for performance
CREATE INDEX idx_notes_folder ON notes(folder);
CREATE INDEX idx_notes_created_at ON notes(created_at DESC);
CREATE INDEX idx_notes_updated_at ON notes(updated_at DESC);
CREATE INDEX idx_notes_tags ON notes USING GIN(tags);
CREATE INDEX idx_notes_search ON notes USING GIN(search_vector);
CREATE INDEX idx_notes_title_trgm ON notes USING GIN(title gin_trgm_ops);

-- Function to update search_vector
CREATE OR REPLACE FUNCTION update_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.content, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(array_to_string(NEW.tags, ' '), '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update search_vector on insert/update
CREATE TRIGGER notes_search_vector
  BEFORE INSERT OR UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_search_vector();

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Full-text search function
CREATE OR REPLACE FUNCTION search_notes(
  search_query TEXT,
  folder_filter folder_type DEFAULT NULL,
  tag_filter TEXT[] DEFAULT NULL,
  date_from TIMESTAMPTZ DEFAULT NULL,
  date_to TIMESTAMPTZ DEFAULT NULL,
  result_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  folder folder_type,
  tags TEXT[],
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    n.id,
    n.title,
    n.content,
    n.folder,
    n.tags,
    n.created_at,
    n.updated_at,
    CASE
      WHEN search_query IS NULL OR search_query = '' THEN 0::REAL
      ELSE ts_rank(n.search_vector, websearch_to_tsquery('english', search_query))
    END AS rank
  FROM notes n
  WHERE
    (search_query IS NULL OR search_query = '' OR
     n.search_vector @@ websearch_to_tsquery('english', search_query))
    AND (folder_filter IS NULL OR n.folder = folder_filter)
    AND (tag_filter IS NULL OR n.tags && tag_filter)
    AND (date_from IS NULL OR n.created_at >= date_from)
    AND (date_to IS NULL OR n.created_at <= date_to)
  ORDER BY rank DESC, n.updated_at DESC
  LIMIT result_limit;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security (disabled for single-user)
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Allow all operations for anon users (single-user mode)
CREATE POLICY "Allow all for anon" ON notes
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);
