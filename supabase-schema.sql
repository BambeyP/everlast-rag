-- Enable the pgvector extension for vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- WORKSPACES TABLE
-- ============================================
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default workspace
INSERT INTO workspaces (name) VALUES ('Default');

-- ============================================
-- VIDEOS TABLE
-- ============================================
CREATE TABLE videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL, -- YouTube video ID (e.g., "dQw4w9WgXcQ")
  title TEXT,
  channel TEXT,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure unique video per workspace
  UNIQUE(workspace_id, video_id)
);

CREATE INDEX videos_workspace_idx ON videos(workspace_id);
CREATE INDEX videos_video_id_idx ON videos(video_id);

-- ============================================
-- CHUNKS TABLE (transcript segments)
-- ============================================
CREATE TABLE chunks (
  id BIGSERIAL PRIMARY KEY,
  video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding VECTOR(1536),
  chunk_index INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX chunks_video_idx ON chunks(video_id);
-- IVFFlat index: good balance of speed and recall for vector search
-- lists=100: number of clusters (tune based on data size, sqrt(n) is a good rule)
CREATE INDEX chunks_embedding_idx ON chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Match chunks by similarity with workspace filter, similarity threshold, and optional video filter
CREATE FUNCTION match_chunks(
  query_embedding VECTOR(1536),
  match_count INT DEFAULT 10,
  p_workspace_id UUID DEFAULT NULL,
  min_similarity FLOAT DEFAULT 0.3,
  p_video_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
  chunk_id BIGINT,
  content TEXT,
  similarity FLOAT,
  video_uuid UUID,
  video_id TEXT,
  video_title TEXT,
  video_channel TEXT,
  video_url TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id AS chunk_id,
    c.content,
    1 - (c.embedding <=> query_embedding) AS similarity,
    v.id AS video_uuid,
    v.video_id,
    v.title AS video_title,
    v.channel AS video_channel,
    v.url AS video_url
  FROM chunks c
  JOIN videos v ON c.video_id = v.id
  WHERE (p_workspace_id IS NULL OR v.workspace_id = p_workspace_id)
    AND (p_video_ids IS NULL OR v.id = ANY(p_video_ids))
    AND (1 - (c.embedding <=> query_embedding)) >= min_similarity
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Get chunk count for a workspace
CREATE FUNCTION get_chunk_count(p_workspace_id UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  chunk_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO chunk_count
  FROM chunks c
  JOIN videos v ON c.video_id = v.id
  WHERE (p_workspace_id IS NULL OR v.workspace_id = p_workspace_id);
  
  RETURN chunk_count;
END;
$$;

-- Get video count for a workspace
CREATE FUNCTION get_video_count(p_workspace_id UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  video_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO video_count
  FROM videos
  WHERE (p_workspace_id IS NULL OR workspace_id = p_workspace_id);
  
  RETURN video_count;
END;
$$;
