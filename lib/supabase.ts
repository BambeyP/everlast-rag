import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _supabase: SupabaseClient | null = null;

// Lazy initialization of Supabase client
export function getSupabase(): SupabaseClient {
  if (_supabase) {
    return _supabase;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  _supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return _supabase;
}

// Export for backwards compatibility (lazy getter)
export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    return getSupabase()[prop as keyof SupabaseClient];
  },
});

// Database types
export interface Workspace {
  id: string;
  name: string;
  created_at: string;
}

export interface Video {
  id: string;
  workspace_id: string;
  video_id: string;
  title: string | null;
  channel: string | null;
  url: string;
  created_at: string;
}

export interface Chunk {
  id: number;
  video_id: string;
  content: string;
  embedding?: number[];
  chunk_index: number | null;
  created_at: string;
}

// Result from match_chunks RPC
export interface MatchChunkResult {
  chunk_id: number;
  content: string;
  similarity: number;
  video_uuid: string;
  video_id: string;
  video_title: string | null;
  video_channel: string | null;
  video_url: string;
}
