"use client";

import { useState } from "react";

interface IngestPanelProps {
  workspaceId?: string;
  onIngestComplete?: () => void;
}

interface IngestResult {
  success: boolean;
  message: string;
  videosProcessed?: number;
  videosSkipped?: number;
  chunksStored?: number;
  errors?: string[];
}

export default function IngestPanel({ workspaceId, onIngestComplete }: IngestPanelProps) {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<IngestResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const validateUrl = (input: string): boolean => {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
    return youtubeRegex.test(input);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim()) {
      setResult({ success: false, message: "Please enter a YouTube URL" });
      return;
    }

    if (!validateUrl(url)) {
      setResult({ success: false, message: "Please enter a valid YouTube URL" });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, workspaceId }),
      });

      const data: IngestResult = await response.json();
      setResult(data);

      if (data.success) {
        setUrl("");
        onIngestComplete?.();
      }
    } catch (error) {
      setResult({
        success: false,
        message: error instanceof Error ? error.message : "Failed to ingest video",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card">
      {/* Header with toggle */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-accent"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <h2 className="text-lg font-medium">Ingest YouTube Video</h2>
        </div>
        <svg
          className={`w-5 h-5 text-text-secondary transition-transform ${
            isExpanded ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Expandable content */}
      {isExpanded && (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-text-secondary">
            Paste a YouTube video or playlist URL to extract and index transcripts for Q&A.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or playlist URL"
                className="input-field flex-1"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !url.trim()}
                className="btn-primary whitespace-nowrap"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Processing...
                  </span>
                ) : (
                  "Ingest"
                )}
              </button>
            </div>
          </form>

          {/* Result feedback */}
          {result && (
            <div
              className={`p-3 rounded-lg text-sm ${
                result.success
                  ? "bg-green-500/10 border border-green-500/30 text-green-400"
                  : "bg-red-500/10 border border-red-500/30 text-red-400"
              }`}
            >
              <div className="flex items-start gap-2">
                {result.success ? (
                  <svg
                    className="w-5 h-5 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                )}
                <div>
                  <p>{result.message}</p>
                  {result.success && (result.chunksStored || result.videosSkipped) && (
                    <p className="mt-1 text-xs opacity-80">
                      {result.videosProcessed ? `${result.videosProcessed} video(s) processed` : ""}
                      {result.videosProcessed && result.videosSkipped ? ", " : ""}
                      {result.videosSkipped ? `${result.videosSkipped} skipped (already exists)` : ""}
                      {result.chunksStored ? `, ${result.chunksStored} chunks indexed` : ""}
                    </p>
                  )}
                  {result.errors && result.errors.length > 0 && (
                    <ul className="mt-2 text-xs opacity-80 list-disc list-inside">
                      {result.errors.map((error, i) => (
                        <li key={i}>{error}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Loading state with progress */}
          {isLoading && (
            <div className="flex items-center gap-3 text-sm text-text-secondary">
              <div className="flex gap-1">
                <span className="typing-dot w-2 h-2 bg-accent rounded-full" />
                <span className="typing-dot w-2 h-2 bg-accent rounded-full" />
                <span className="typing-dot w-2 h-2 bg-accent rounded-full" />
              </div>
              <span>Extracting transcript and generating embeddings...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
