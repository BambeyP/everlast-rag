"use client";

import { useState, useEffect, useRef } from "react";

interface Workspace {
  id: string;
  name: string;
  created_at: string;
}

interface HeaderProps {
  videoCount?: number;
  chunkCount?: number;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  onWorkspaceChange: (workspace: Workspace) => void;
  onCreateWorkspace: () => void;
  onDeleteWorkspace: (id: string) => void;
  onAddVideo: () => void;
}

export default function Header({
  videoCount = 0,
  chunkCount = 0,
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onCreateWorkspace,
  onDeleteWorkspace,
  onAddVideo,
}: HeaderProps) {
  const [mounted, setMounted] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Delete this workspace? All associated videos will be removed.")) {
      onDeleteWorkspace(id);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <svg
                className="w-4 h-4 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <span className="text-lg font-semibold text-text-primary hidden sm:block">
              Everlast RAG
            </span>
          </div>

          {/* Center: Workspace Selector */}
          {mounted && (
            <div className="flex items-center gap-2">
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center gap-2 bg-surface hover:bg-border border border-border rounded-lg px-3 py-1.5 text-sm transition-colors"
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
                      d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                    />
                  </svg>
                  <span className="max-w-[150px] truncate">
                    {currentWorkspace?.name || "Select Workspace"}
                  </span>
                  <svg
                    className={`w-4 h-4 text-text-secondary transition-transform ${
                      isDropdownOpen ? "rotate-180" : ""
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

                {/* Dropdown */}
                {isDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-56 bg-surface border border-border rounded-lg shadow-xl overflow-hidden z-50">
                    <div className="max-h-64 overflow-y-auto">
                      {workspaces.map((workspace) => (
                        <div
                          key={workspace.id}
                          className={`flex items-center justify-between px-4 py-2.5 hover:bg-border cursor-pointer ${
                            currentWorkspace?.id === workspace.id ? "bg-accent/10" : ""
                          }`}
                          onClick={() => {
                            onWorkspaceChange(workspace);
                            setIsDropdownOpen(false);
                          }}
                        >
                          <span className="text-sm truncate flex-1">{workspace.name}</span>
                          {workspaces.length > 1 && (
                            <button
                              onClick={(e) => handleDelete(e, workspace.id)}
                              className="ml-2 p-1 text-text-secondary hover:text-red-400 transition-colors"
                              title="Delete workspace"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-border">
                      <button
                        onClick={() => {
                          setIsDropdownOpen(false);
                          onCreateWorkspace();
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-accent hover:bg-border transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        New Workspace
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Stats Badge */}
              <div className="hidden sm:flex items-center gap-1 text-xs text-text-secondary bg-surface border border-border rounded-lg px-2 py-1">
                <span className="font-medium text-text-primary">{videoCount}</span>
                <span>videos</span>
              </div>
            </div>
          )}

          {/* Right: Add Video Button */}
          {mounted && (
            <button
              onClick={onAddVideo}
              className="btn-primary flex items-center gap-2 py-1.5 px-3 text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="hidden sm:inline">Add Video</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
