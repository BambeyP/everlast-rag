import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Get workspaceId from query params
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get("workspaceId") || undefined;

    // Dynamic import to avoid build-time initialization
    const { getChunkCount, getVideoCount } = await import("@/lib/vectorStore");
    
    const [chunkCount, videoCount] = await Promise.all([
      getChunkCount(workspaceId),
      getVideoCount(workspaceId),
    ]);
    
    return NextResponse.json({ 
      chunkCount,
      videoCount,
      // Keep 'count' for backwards compatibility
      count: chunkCount,
    });
  } catch (error) {
    console.error("Stats error:", error);
    return NextResponse.json({ chunkCount: 0, videoCount: 0, count: 0 });
  }
}
