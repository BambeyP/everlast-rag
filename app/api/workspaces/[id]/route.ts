import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// DELETE /api/workspaces/[id] - Delete workspace
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const supabase = getSupabase();

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Workspace ID is required" },
        { status: 400 }
      );
    }

    // Check if this is the last workspace
    const { count } = await supabase
      .from("workspaces")
      .select("*", { count: "exact", head: true });

    if (count && count <= 1) {
      return NextResponse.json(
        { success: false, message: "Cannot delete the last workspace" },
        { status: 400 }
      );
    }

    // Delete the workspace (documents will cascade delete)
    const { error } = await supabase
      .from("workspaces")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting workspace:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Workspace deleted successfully",
    });
  } catch (error) {
    console.error("Workspace DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete workspace" },
      { status: 500 }
    );
  }
}

// GET /api/workspaces/[id] - Get single workspace
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const supabase = getSupabase();

    const { id } = await params;

    const { data, error } = await supabase
      .from("workspaces")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching workspace:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      workspace: data,
    });
  } catch (error) {
    console.error("Workspace GET error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch workspace" },
      { status: 500 }
    );
  }
}
