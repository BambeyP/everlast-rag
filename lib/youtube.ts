import { YoutubeTranscript } from "@danielxceron/youtube-transcript";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

// Decode HTML entities in transcript text
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'")
    .replace(/&#x22;/g, '"')
    .replace(/&nbsp;/g, " ");
}

// YouTube URL patterns
const VIDEO_REGEX = /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
const PLAYLIST_REGEX = /youtube\.com\/.*[?&]list=([a-zA-Z0-9_-]+)/;
const CHANNEL_REGEX = /youtube\.com\/(?:c\/|channel\/|@)([a-zA-Z0-9_-]+)/;

export type YouTubeUrlType = "video" | "playlist" | "channel" | "unknown";

export interface ParsedYouTubeUrl {
  type: YouTubeUrlType;
  id: string | null;
  url: string;
}

export interface VideoInfo {
  videoId: string;
  title: string;
  channel: string;
  url: string;
}

export interface TranscriptChunk {
  content: string;
  chunkIndex: number;
}

export interface ProcessedVideo {
  videoInfo: VideoInfo;
  chunks: TranscriptChunk[];
  error?: string;
}

interface TranscriptSegment {
  text: string;
  duration: number;
  offset: number;
}

// Parse YouTube URL to determine type and extract ID
export function parseYouTubeUrl(url: string): ParsedYouTubeUrl {
  // Check for video URL
  const videoMatch = url.match(VIDEO_REGEX);
  if (videoMatch) {
    return { type: "video", id: videoMatch[1], url };
  }

  // Check for playlist URL
  const playlistMatch = url.match(PLAYLIST_REGEX);
  if (playlistMatch) {
    return { type: "playlist", id: playlistMatch[1], url };
  }

  // Check for channel URL
  const channelMatch = url.match(CHANNEL_REGEX);
  if (channelMatch) {
    return { type: "channel", id: channelMatch[1], url };
  }

  return { type: "unknown", id: null, url };
}

// Validate if a string is a valid YouTube URL
export function isValidYouTubeUrl(url: string): boolean {
  const parsed = parseYouTubeUrl(url);
  return parsed.type !== "unknown" && parsed.id !== null;
}

// Create a standard YouTube video URL from video ID
export function getVideoUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

// Text splitter configuration
// 600 chars balances context and retrieval precision
// 150 char overlap maintains continuity across chunk boundaries
const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 600,
  chunkOverlap: 150,
  separators: ["\n\n", "\n", ". ", " ", ""],
});

// Fetch video metadata using oEmbed API (no API key required)
async function fetchVideoMetadata(videoId: string): Promise<{ title: string; channel: string }> {
  try {
    const oEmbedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const response = await fetch(oEmbedUrl);
    
    if (!response.ok) {
      return { title: `Video ${videoId}`, channel: "Unknown" };
    }
    
    const data = await response.json();
    return {
      title: data.title || `Video ${videoId}`,
      channel: data.author_name || "Unknown",
    };
  } catch {
    return { title: `Video ${videoId}`, channel: "Unknown" };
  }
}

// Supported languages for fallback
const LANGUAGE_FALLBACKS = ["en", "de", "es", "fr", "pt", "it", "nl", "pl", "ru", "ja", "ko", "zh"];

// Load transcript for a single video
export async function loadVideoTranscript(videoId: string): Promise<ProcessedVideo> {
  const videoUrl = getVideoUrl(videoId);
  
  try {
    // Try fetching transcript - auto-detect first, then specific languages
    let transcriptSegments: TranscriptSegment[] | null = null;
    let usedLanguage = "";
    
    // First try auto-detect (no language specified)
    try {
      const result = await YoutubeTranscript.fetchTranscript(videoId);
      if (result && result.length > 0) {
        transcriptSegments = result;
        usedLanguage = (result[0] as { lang?: string })?.lang || "auto";
      }
    } catch (autoError) {
      console.log(`Auto-detect failed for ${videoId}, trying specific languages...`);
    }
    
    // If auto-detect failed, try specific languages
    if (!transcriptSegments) {
      for (const lang of LANGUAGE_FALLBACKS) {
        try {
          const result = await YoutubeTranscript.fetchTranscript(videoId, { lang });
          if (result && result.length > 0) {
            transcriptSegments = result;
            usedLanguage = lang;
            break;
          }
        } catch {
          continue;
        }
      }
    }

    if (!transcriptSegments || transcriptSegments.length === 0) {
      return {
        videoInfo: {
          videoId,
          title: "Unknown",
          channel: "Unknown",
          url: videoUrl,
        },
        chunks: [],
        error: "No transcript available for this video (captions may be disabled)",
      };
    }

    console.log(`Loaded transcript for ${videoId} in language: ${usedLanguage} (${transcriptSegments.length} segments)`);

    // Fetch video metadata
    const metadata = await fetchVideoMetadata(videoId);
    
    const videoInfo: VideoInfo = {
      videoId,
      title: metadata.title,
      channel: metadata.channel,
      url: videoUrl,
    };

    // Combine transcript segments into full text and decode HTML entities
    const fullTranscript = decodeHtmlEntities(
      transcriptSegments.map((segment) => segment.text).join(" ")
    );

    // Split into chunks
    const textChunks = await textSplitter.splitText(fullTranscript);

    // Create chunk objects
    const chunks: TranscriptChunk[] = textChunks.map((content, index) => ({
      content,
      chunkIndex: index,
    }));

    console.log(`Created ${chunks.length} chunks for ${videoId}`);

    return {
      videoInfo,
      chunks,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`Error loading transcript for ${videoId}:`, errorMessage);
    
    let userFriendlyError = `Failed to load transcript: ${errorMessage}`;
    if (errorMessage.includes("disabled") || errorMessage.includes("Transcript")) {
      userFriendlyError = "Transcript not available for this video (captions may be disabled)";
    } else if (errorMessage.includes("unavailable") || errorMessage.includes("private")) {
      userFriendlyError = "Video is unavailable or private";
    }
    
    return {
      videoInfo: {
        videoId,
        title: "Unknown",
        channel: "Unknown",
        url: videoUrl,
      },
      chunks: [],
      error: userFriendlyError,
    };
  }
}

// Extract video IDs from a playlist by scraping the playlist page
export async function getPlaylistVideoIds(playlistId: string): Promise<string[]> {
  try {
    const playlistUrl = `https://www.youtube.com/playlist?list=${playlistId}`;
    
    const response = await fetch(playlistUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    if (!response.ok) {
      console.error(`Failed to fetch playlist: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const videoIds: string[] = [];
    
    // Pattern 1: Look for videoId in the ytInitialData JSON
    const ytInitialDataMatch = html.match(/var ytInitialData = (\{[\s\S]*?\});/);
    if (ytInitialDataMatch) {
      try {
        const data = JSON.parse(ytInitialDataMatch[1]);
        const contents = data?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents?.[0]?.playlistVideoListRenderer?.contents;
        
        if (contents && Array.isArray(contents)) {
          for (const item of contents) {
            const videoId = item?.playlistVideoRenderer?.videoId;
            if (videoId && typeof videoId === "string") {
              videoIds.push(videoId);
            }
          }
        }
      } catch (parseError) {
        console.log("Could not parse ytInitialData, trying regex fallback");
      }
    }

    // Pattern 2: Fallback - use regex to find video IDs
    if (videoIds.length === 0) {
      const watchUrlPattern = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      let match;
      const seenIds = new Set<string>();
      
      while ((match = watchUrlPattern.exec(html)) !== null) {
        const videoId = match[1];
        if (!seenIds.has(videoId)) {
          seenIds.add(videoId);
          videoIds.push(videoId);
        }
      }
    }

    // Pattern 3: Another fallback - look for /watch?v= URLs
    if (videoIds.length === 0) {
      const watchPattern = /\/watch\?v=([a-zA-Z0-9_-]{11})/g;
      let match;
      const seenIds = new Set<string>();
      
      while ((match = watchPattern.exec(html)) !== null) {
        const videoId = match[1];
        if (!seenIds.has(videoId)) {
          seenIds.add(videoId);
          videoIds.push(videoId);
        }
      }
    }

    console.log(`Found ${videoIds.length} videos in playlist ${playlistId}`);
    return videoIds;
  } catch (error) {
    console.error(`Error fetching playlist ${playlistId}:`, error);
    return [];
  }
}

// Extract video IDs from a channel (basic implementation)
export async function getChannelVideoIds(channelId: string): Promise<string[]> {
  console.warn(
    `Channel extraction for ${channelId} requires YouTube Data API. ` +
    "Please provide individual video URLs or implement API integration."
  );
  return [];
}
