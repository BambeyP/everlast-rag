import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 300; // 5 minutes for long operations
export const dynamic = "force-dynamic";

interface IngestRequest {
  url: string;
  workspaceId?: string;
}

interface IngestResponse {
  success: boolean;
  message: string;
  videosProcessed?: number;
  videosSkipped?: number;
  chunksStored?: number;
  errors?: string[];
}

export async function POST(request: NextRequest): Promise<NextResponse<IngestResponse>> {
  try {
    // Dynamic imports to avoid build-time initialization
    const {
      parseYouTubeUrl,
      isValidYouTubeUrl,
      loadVideoTranscript,
      getPlaylistVideoIds,
      getChannelVideoIds,
    } = await import("@/lib/youtube");
    const { upsertVideo, addChunks, videoExistsInWorkspace } = await import("@/lib/vectorStore");

    const body: IngestRequest = await request.json();
    const { url, workspaceId } = body;

    // Validate input
    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { success: false, message: "URL is required" },
        { status: 400 }
      );
    }

    if (!isValidYouTubeUrl(url)) {
      return NextResponse.json(
        { success: false, message: "Invalid YouTube URL" },
        { status: 400 }
      );
    }

    if (!workspaceId) {
      return NextResponse.json(
        { success: false, message: "Workspace ID is required" },
        { status: 400 }
      );
    }

    const parsed = parseYouTubeUrl(url);
    let videoIds: string[] = [];
    const errors: string[] = [];

    // Handle different URL types
    switch (parsed.type) {
      case "video":
        if (parsed.id) {
          videoIds = [parsed.id];
        }
        break;

      case "playlist":
        if (parsed.id) {
          console.log(`Fetching videos from playlist: ${parsed.id}`);
          videoIds = await getPlaylistVideoIds(parsed.id);
          
          if (videoIds.length === 0) {
            // Fallback: try to extract video ID if present in playlist URL
            const videoMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
            if (videoMatch) {
              videoIds = [videoMatch[1]];
              errors.push(
                "Could not extract playlist videos. Only processing the current video."
              );
            } else {
              return NextResponse.json(
                {
                  success: false,
                  message:
                    "Could not extract videos from playlist. The playlist may be private or empty.",
                },
                { status: 400 }
              );
            }
          } else {
            console.log(`Found ${videoIds.length} videos in playlist`);
          }
        }
        break;

      case "channel":
        if (parsed.id) {
          videoIds = await getChannelVideoIds(parsed.id);
          if (videoIds.length === 0) {
            return NextResponse.json(
              {
                success: false,
                message:
                  "Channel processing requires YouTube Data API. Please provide individual video URLs.",
              },
              { status: 400 }
            );
          }
        }
        break;

      default:
        return NextResponse.json(
          { success: false, message: "Could not parse YouTube URL" },
          { status: 400 }
        );
    }

    if (videoIds.length === 0) {
      return NextResponse.json(
        { success: false, message: "No videos found to process" },
        { status: 400 }
      );
    }

    // Process videos
    let totalChunks = 0;
    let processedVideos = 0;
    let skippedVideos = 0;

    for (const videoId of videoIds) {
      try {
        // Check if video already exists in this workspace
        const exists = await videoExistsInWorkspace(videoId, workspaceId);
        if (exists) {
          console.log(`Video ${videoId} already exists in workspace, skipping`);
          skippedVideos++;
          continue;
        }

        const result = await loadVideoTranscript(videoId);

        if (result.error) {
          errors.push(`Video ${videoId}: ${result.error}`);
          continue;
        }

        if (result.chunks.length > 0) {
          // Create video record
          const videoUuid = await upsertVideo(result.videoInfo, workspaceId);

          // Store chunks
          await addChunks(videoUuid, result.chunks);
          
          totalChunks += result.chunks.length;
          processedVideos++;
          
          console.log(`Processed video ${videoId}: ${result.chunks.length} chunks`);
        } else {
          errors.push(`Video ${videoId}: No transcript content found`);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        errors.push(`Video ${videoId}: ${errorMessage}`);
      }
    }

    if (processedVideos === 0 && skippedVideos === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Failed to process any videos",
          errors,
        },
        { status: 500 }
      );
    }

    // Build response message
    let message = "";
    if (processedVideos > 0) {
      message = `Successfully processed ${processedVideos} video(s)`;
    }
    if (skippedVideos > 0) {
      message += message ? `. ${skippedVideos} video(s) already existed and were skipped` : `${skippedVideos} video(s) already existed and were skipped`;
    }

    return NextResponse.json({
      success: true,
      message,
      videosProcessed: processedVideos,
      videosSkipped: skippedVideos,
      chunksStored: totalChunks,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Ingest error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    return NextResponse.json(
      { success: false, message: errorMessage },
      { status: 500 }
    );
  }
}
