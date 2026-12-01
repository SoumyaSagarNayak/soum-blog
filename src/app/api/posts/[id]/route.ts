import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { removeBlogPost } from "@/lib/store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const removed = await removeBlogPost(id);

  if (!removed) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
