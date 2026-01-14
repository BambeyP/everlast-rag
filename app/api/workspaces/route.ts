import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface Workspace {
  id: string;
  name: string;
  created_at: string;
}

// GET /api/workspaces - List all workspaces
export async function GET() {
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from("workspaces")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching workspaces:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      workspaces: data as Workspace[],
    });
  } catch (error) {
    console.error("Workspaces GET error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch workspaces" },
      { status: 500 }
    );
  }
}

// POST /api/workspaces - Create new workspace
export async function POST(request: NextRequest) {
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const supabase = getSupabase();

    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, message: "Workspace name is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("workspaces")
      .insert({ name: name.trim() })
      .select()
      .single();

    if (error) {
      console.error("Error creating workspace:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      workspace: data as Workspace,
    });
  } catch (error) {
    console.error("Workspaces POST error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create workspace" },
      { status: 500 }
    );
  }
}
