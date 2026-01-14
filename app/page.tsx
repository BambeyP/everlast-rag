"use client";

import { useState, useEffect, useCallback } from "react";
import Header from "@/components/Header";
import ChatPanel from "@/components/ChatPanel";
import Sidebar from "@/components/Sidebar";
import WorkspaceModal from "@/components/WorkspaceModal";
import IngestModal from "@/components/IngestModal";

interface Workspace {
  id: string;
  name: string;
  created_at: string;
}

const WORKSPACE_STORAGE_KEY = "everlast-rag-workspace";

export default function Home() {
  const [videoCount, setVideoCount] = useState(0);
  const [chunkCount, setChunkCount] = useState(0);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [isIngestModalOpen, setIsIngestModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Fetch workspaces
  const fetchWorkspaces = useCallback(async () => {
    try {
      const response = await fetch("/api/workspaces");
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.workspaces) {
          setWorkspaces(data.workspaces);
          return data.workspaces as Workspace[];
        }
      }
    } catch (error) {
      console.error("Failed to fetch workspaces:", error);
    }
    return [];
  }, []);

  // Fetch stats for current workspace
  const fetchStats = useCallback(async (workspaceId?: string) => {
    try {
      const url = workspaceId
        ? `/api/stats?workspaceId=${workspaceId}`
        : "/api/stats";
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setVideoCount(data.videoCount || 0);
        setChunkCount(data.chunkCount || 0);
      }
    } catch {
      // Silently fail - stats are not critical
    }
  }, []);

  // Initialize workspaces on mount
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      const loadedWorkspaces = await fetchWorkspaces();

      if (loadedWorkspaces.length > 0) {
        const savedWorkspaceId = localStorage.getItem(WORKSPACE_STORAGE_KEY);
        const savedWorkspace = loadedWorkspaces.find(
          (w: Workspace) => w.id === savedWorkspaceId
        );

        if (savedWorkspace) {
          setCurrentWorkspace(savedWorkspace);
          await fetchStats(savedWorkspace.id);
        } else {
          setCurrentWorkspace(loadedWorkspaces[0]);
          await fetchStats(loadedWorkspaces[0].id);
        }
      }
      setIsLoading(false);
    };

    init();
  }, [fetchWorkspaces, fetchStats]);

  // Handle workspace change
  const handleWorkspaceChange = useCallback(
    async (workspace: Workspace) => {
      setCurrentWorkspace(workspace);
      localStorage.setItem(WORKSPACE_STORAGE_KEY, workspace.id);
      await fetchStats(workspace.id);
    },
    [fetchStats]
  );

  // Create new workspace
  const handleCreateWorkspace = async (name: string) => {
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.workspace) {
          const newWorkspace = data.workspace as Workspace;
          setWorkspaces((prev) => [...prev, newWorkspace]);
          handleWorkspaceChange(newWorkspace);
        }
      }
    } catch (error) {
      console.error("Failed to create workspace:", error);
    }
  };

  // Delete workspace
  const handleDeleteWorkspace = async (id: string) => {
    try {
      const response = await fetch(`/api/workspaces/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setWorkspaces((prev) => prev.filter((w) => w.id !== id));

        if (currentWorkspace?.id === id) {
          const remaining = workspaces.filter((w) => w.id !== id);
          if (remaining.length > 0) {
            handleWorkspaceChange(remaining[0]);
          }
        }
      }
    } catch (error) {
      console.error("Failed to delete workspace:", error);
    }
  };

  // Handle ingest success
  const handleIngestSuccess = () => {
    fetchStats(currentWorkspace?.id);
    setRefreshTrigger((prev) => prev + 1);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-text-secondary">
          <svg className="animate-spin w-6 h-6" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header
        videoCount={videoCount}
        chunkCount={chunkCount}
        workspaces={workspaces}
        currentWorkspace={currentWorkspace}
        onWorkspaceChange={handleWorkspaceChange}
        onCreateWorkspace={() => setIsWorkspaceModalOpen(true)}
        onDeleteWorkspace={handleDeleteWorkspace}
        onAddVideo={() => setIsIngestModalOpen(true)}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Panel - Main Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <ChatPanel workspaceId={currentWorkspace?.id} />
        </div>

        {/* Sidebar - Video List */}
        <div className="hidden md:block w-72 flex-shrink-0">
          <Sidebar
            workspaceId={currentWorkspace?.id}
            refreshTrigger={refreshTrigger}
          />
        </div>
      </div>

      {/* Modals */}
      <WorkspaceModal
        isOpen={isWorkspaceModalOpen}
        onClose={() => setIsWorkspaceModalOpen(false)}
        onSubmit={handleCreateWorkspace}
      />

      <IngestModal
        isOpen={isIngestModalOpen}
        onClose={() => setIsIngestModalOpen(false)}
        workspaceId={currentWorkspace?.id}
        onSuccess={handleIngestSuccess}
      />
    </div>
  );
}
