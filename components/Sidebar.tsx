"use client";

import { useState, useEffect } from "react";

interface Video {
  id: string;
  video_id: string;
  title: string | null;
  channel: string | null;
  url: string;
  created_at: string;
}

interface SidebarProps {
  workspaceId?: string;
  refreshTrigger?: number;
}

export default function Sidebar({ workspaceId, refreshTrigger }: SidebarProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!workspaceId) {
      setVideos([]);
      return;
    }

    const fetchVideos = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/videos?workspaceId=${workspaceId}`);
        if (response.ok) {
          const data = await response.json();
          setVideos(data.videos || []);
        }
      } catch (error) {
        console.error("Failed to fetch videos:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchVideos();
  }, [workspaceId, refreshTrigger]);

  return (
    <div className="h-full flex flex-col bg-surface border-l border-border">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary">Videos</h2>
        <p className="text-xs text-text-secondary mt-0.5">
          {videos.length} video{videos.length !== 1 ? "s" : ""} in workspace
        </p>
      </div>

      {/* Video List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-text-secondary text-sm">
            Loading...
          </div>
        ) : videos.length === 0 ? (
          <div className="p-4 text-center">
            <div className="w-12 h-12 bg-background rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-text-secondary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-sm text-text-secondary">No videos yet</p>
            <p className="text-xs text-text-secondary mt-1">
              Add a YouTube video to get started
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {videos.map((video) => (
              <a
                key={video.id}
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-3 hover:bg-background transition-colors group"
              >
                <div className="flex items-start gap-3">
                  {/* YouTube Icon */}
                  <div className="w-8 h-8 bg-red-500/10 rounded flex items-center justify-center flex-shrink-0">
                    <svg
                      className="w-4 h-4 text-red-500"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate group-hover:text-accent transition-colors">
                      {video.title || "Untitled Video"}
                    </p>
                    <p className="text-xs text-text-secondary truncate">
                      {video.channel || "Unknown Channel"}
                    </p>
                  </div>
                  {/* External link icon */}
                  <svg
                    className="w-4 h-4 text-text-secondary opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
