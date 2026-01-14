"use client";

import { useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";

interface Source {
  title: string;
  channel: string;
  videoId: string;
  url: string;
  similarity: number;
  excerpt: string;
}

interface GroupedSource {
  videoId: string;
  title: string;
  channel: string;
  url: string;
  excerpts: { text: string; similarity: number }[];
}

interface MessageBubbleProps {
  type: "user" | "assistant";
  content: string;
  sources?: Source[];
  isLoading?: boolean;
}

function SourceCard({ source }: { source: GroupedSource }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const hasMultiple = source.excerpts.length > 1;
  const currentExcerpt = source.excerpts[currentIndex];

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => Math.min(prev + 1, source.excerpts.length - 1));
  };

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  };

  return (
    <div className="bg-background border border-border rounded-lg overflow-hidden">
      {/* Header - always visible */}
      <div
        className="flex items-center gap-2 p-2.5 cursor-pointer hover:bg-surface/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* YouTube Icon */}
        <div className="w-6 h-6 bg-red-500/10 rounded flex items-center justify-center flex-shrink-0">
          <svg
            className="w-3 h-3 text-red-500"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
        </div>

        {/* Title & Channel */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-text-primary truncate">
            {source.title}
          </p>
          <p className="text-[10px] text-text-secondary truncate">
            {source.channel}
          </p>
        </div>

        {/* Passage count badge */}
        {hasMultiple && (
          <span className="text-[10px] text-accent bg-accent/10 px-1.5 py-0.5 rounded">
            {source.excerpts.length} passages
          </span>
        )}

        {/* Expand/collapse icon */}
        <svg
          className={`w-4 h-4 text-text-secondary transition-transform ${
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
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="border-t border-border">
          {/* Transcript excerpt with navigation */}
          <div className="p-3 bg-surface/30">
            {/* Navigation header for multiple passages */}
            {hasMultiple && (
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-text-secondary">
                  Passage {currentIndex + 1} of {source.excerpts.length}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={goPrev}
                    disabled={currentIndex === 0}
                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-background disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg
                      className="w-4 h-4 text-text-secondary"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={goNext}
                    disabled={currentIndex === source.excerpts.length - 1}
                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-background disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg
                      className="w-4 h-4 text-text-secondary"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Current excerpt */}
            <div className="relative">
              {!hasMultiple && (
                <p className="text-xs text-text-secondary mb-2 font-medium">
                  Relevant excerpt:
                </p>
              )}
              <p className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap">
                "{currentExcerpt.text}"
              </p>
              <p className="text-[10px] text-text-secondary mt-2">
                {Math.round(currentExcerpt.similarity * 100)}% match
              </p>
            </div>

            {/* Dot indicators for multiple passages */}
            {hasMultiple && (
              <div className="flex items-center justify-center gap-1 mt-3">
                {source.excerpts.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(idx);
                    }}
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      idx === currentIndex
                        ? "bg-accent"
                        : "bg-text-secondary/30 hover:bg-text-secondary/50"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Action button */}
          <div className="p-2 border-t border-border">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-1.5 text-xs font-medium text-accent hover:bg-accent/10 rounded transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <svg
                className="w-3.5 h-3.5"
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
              Watch on YouTube
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MessageBubble({
  type,
  content,
  sources,
  isLoading,
}: MessageBubbleProps) {
  const isUser = type === "user";

  // Group sources by video (max 3 passages per video)
  const groupedSources = useMemo(() => {
    if (!sources) return [];

    const MAX_PASSAGES_PER_VIDEO = 3;
    const groups = new Map<string, GroupedSource>();

    for (const source of sources) {
      if (groups.has(source.videoId)) {
        const group = groups.get(source.videoId)!;
        if (group.excerpts.length < MAX_PASSAGES_PER_VIDEO) {
          group.excerpts.push({
            text: source.excerpt,
            similarity: source.similarity,
          });
        }
      } else {
        groups.set(source.videoId, {
          videoId: source.videoId,
          title: source.title,
          channel: source.channel,
          url: source.url,
          excerpts: [{ text: source.excerpt, similarity: source.similarity }],
        });
      }
    }

    return Array.from(groups.values());
  }, [sources]);

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] ${
          isUser
            ? "bg-accent text-white rounded-2xl rounded-br-md"
            : "bg-surface border border-border rounded-2xl rounded-bl-md"
        } px-4 py-3`}
      >
        {isLoading ? (
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <span className="typing-dot w-2 h-2 bg-text-secondary rounded-full" />
              <span className="typing-dot w-2 h-2 bg-text-secondary rounded-full" />
              <span className="typing-dot w-2 h-2 bg-text-secondary rounded-full" />
            </div>
            <span className="text-sm text-text-secondary">Thinking...</span>
          </div>
        ) : (
          <>
            {/* Message content */}
            {isUser ? (
              <div className="text-sm leading-relaxed whitespace-pre-wrap text-white">
                {content}
              </div>
            ) : (
              <div className="text-sm leading-relaxed text-text-primary prose prose-sm prose-invert max-w-none prose-headings:text-text-primary prose-headings:font-semibold prose-headings:mt-4 prose-headings:mb-2 prose-p:my-2 prose-ul:my-2 prose-li:my-0.5 prose-strong:text-text-primary prose-strong:font-semibold">
                <ReactMarkdown>{content}</ReactMarkdown>
              </div>
            )}

            {/* Sources for assistant messages */}
            {!isUser && groupedSources.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-xs text-text-secondary mb-2">
                  {groupedSources.length} video{groupedSources.length !== 1 ? "s" : ""} referenced:
                </p>
                <div className="space-y-2">
                  {groupedSources.map((source) => (
                    <SourceCard key={source.videoId} source={source} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
