import { NextResponse } from "next/server";
import { togglePostLike } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      action?: "like" | "unlike";
    };
    const action = body.action === "unlike" ? "unlike" : "like";

    const likes = await togglePostLike(id, action);
    if (likes === null) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    return NextResponse.json({ likes });
  } catch {
    return NextResponse.json(
      { error: "Failed to update like." },
      { status: 500 }
    );
  }
}
