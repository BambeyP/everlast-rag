import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get("workspaceId");

    if (!workspaceId) {
      return NextResponse.json(
        { success: false, message: "Workspace ID is required" },
        { status: 400 }
      );
    }

    const { getVideosInWorkspace } = await import("@/lib/vectorStore");
    const videos = await getVideosInWorkspace(workspaceId);

    return NextResponse.json({
      success: true,
      videos,
    });
  } catch (error) {
    console.error("Videos error:", error);
    return NextResponse.json(
      { success: false, videos: [] },
      { status: 500 }
    );
  }
}
