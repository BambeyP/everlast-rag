import { getSupabase, type MatchChunkResult, type Video } from "./supabase";
import { getEmbeddings } from "./embeddings";
import type { TranscriptChunk, VideoInfo } from "./youtube";

// Create or get a video record, returns the video's UUID
export async function upsertVideo(
  videoInfo: VideoInfo,
  workspaceId: string
): Promise<string> {
  const supabase = getSupabase();

  // Check if video already exists in this workspace
  const { data: existing, error: selectError } = await supabase
    .from("videos")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("video_id", videoInfo.videoId)
    .single();

  if (selectError && selectError.code !== "PGRST116") {
    throw new Error(`Failed to check video: ${selectError.message}`);
  }

  if (existing) {
    return existing.id;
  }

  // Insert new video
  const { data: newVideo, error: insertError } = await supabase
    .from("videos")
    .insert({
      workspace_id: workspaceId,
      video_id: videoInfo.videoId,
      title: videoInfo.title,
      channel: videoInfo.channel,
      url: videoInfo.url,
    })
    .select("id")
    .single();

  if (insertError) {
    throw new Error(`Failed to insert video: ${insertError.message}`);
  }

  return newVideo.id;
}

// Check if a video already exists in a workspace
export async function videoExistsInWorkspace(
  videoId: string,
  workspaceId?: string
): Promise<boolean> {
  const supabase = getSupabase();

  let query = supabase
    .from("videos")
    .select("id", { count: "exact", head: true })
    .eq("video_id", videoId);

  if (workspaceId) {
    query = query.eq("workspace_id", workspaceId);
  }

  const { count, error } = await query;

  if (error) {
    console.error("Error checking video existence:", error);
    return false;
  }

  return (count || 0) > 0;
}

// Add chunks for a video
export async function addChunks(
  videoUuid: string,
  chunks: TranscriptChunk[]
): Promise<void> {
  const supabase = getSupabase();
  const embeddings = getEmbeddings();

  // Generate embeddings for all chunks
  const texts = chunks.map((chunk) => chunk.content);
  const embeddingVectors = await embeddings.embedDocuments(texts);

  // Prepare records for insertion
  const records = chunks.map((chunk, index) => ({
    video_id: videoUuid,
    content: chunk.content,
    embedding: embeddingVectors[index],
    chunk_index: chunk.chunkIndex,
  }));

  // Insert in batches of 100
  const batchSize = 100;
  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const { error } = await supabase.from("chunks").insert(batch);

    if (error) {
      console.error("Error inserting chunks:", error);
      throw new Error(`Failed to insert chunks: ${error.message}`);
    }
  }
}

// Generate embedding for a query
async function generateQueryEmbedding(query: string): Promise<number[]> {
  const embeddings = getEmbeddings();
  return await embeddings.embedQuery(query);
}

// Retrieval configuration
const RETRIEVAL_CONFIG = {
  // Fetch more candidates than needed, then filter to best results
  fetchCount: 10,
  // Maximum chunks to return after filtering
  returnCount: 5,
  // Minimum similarity threshold (0-1, higher = stricter)
  minSimilarity: 0.3,
};

export interface SimilaritySearchOptions {
  k?: number;
  workspaceId?: string;
  videoIds?: string[];  // Filter to specific videos (UUIDs)
  minSimilarity?: number;
}

// Search for similar chunks with video info
export async function similaritySearch(
  query: string,
  options: SimilaritySearchOptions = {}
): Promise<MatchChunkResult[]> {
  const {
    k = RETRIEVAL_CONFIG.returnCount,
    workspaceId,
    videoIds,
    minSimilarity = RETRIEVAL_CONFIG.minSimilarity,
  } = options;

  const queryEmbedding = await generateQueryEmbedding(query);
  const supabase = getSupabase();

  // Fetch more candidates than needed for better filtering
  const fetchCount = Math.max(k, RETRIEVAL_CONFIG.fetchCount);

  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: queryEmbedding,
    match_count: fetchCount,
    p_workspace_id: workspaceId || null,
    min_similarity: minSimilarity,
    p_video_ids: videoIds || null,
  });

  if (error) {
    console.error("Error searching chunks:", error);
    throw new Error(`Failed to search chunks: ${error.message}`);
  }

  // Return top k results (SQL already filtered by threshold and sorted)
  const results = (data as MatchChunkResult[]) || [];
  return results.slice(0, k);
}

// Get chunk count for a workspace
export async function getChunkCount(workspaceId?: string): Promise<number> {
  const supabase = getSupabase();

  if (workspaceId) {
    const { data, error } = await supabase.rpc("get_chunk_count", {
      p_workspace_id: workspaceId,
    });

    if (error) {
      console.error("Error counting chunks:", error);
      return 0;
    }

    return data || 0;
  }

  const { count, error } = await supabase
    .from("chunks")
    .select("*", { count: "exact", head: true });

  if (error) {
    console.error("Error counting chunks:", error);
    return 0;
  }

  return count || 0;
}

// Get video count for a workspace
export async function getVideoCount(workspaceId?: string): Promise<number> {
  const supabase = getSupabase();

  if (workspaceId) {
    const { data, error } = await supabase.rpc("get_video_count", {
      p_workspace_id: workspaceId,
    });

    if (error) {
      console.error("Error counting videos:", error);
      return 0;
    }

    return data || 0;
  }

  const { count, error } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true });

  if (error) {
    console.error("Error counting videos:", error);
    return 0;
  }

  return count || 0;
}

// Get all videos in a workspace
export async function getVideosInWorkspace(workspaceId: string): Promise<Video[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("videos")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching videos:", error);
    return [];
  }

  return data || [];
}

// Delete a video and all its chunks
export async function deleteVideo(videoUuid: string): Promise<void> {
  const supabase = getSupabase();

  const { error } = await supabase.from("videos").delete().eq("id", videoUuid);

  if (error) {
    throw new Error(`Failed to delete video: ${error.message}`);
  }
}
