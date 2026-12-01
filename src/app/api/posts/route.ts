import crypto from "crypto";
import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import {
  extractFirstImageFromHtml,
  extractPlainTextExcerpt,
  normalizeTag,
  slugifyTitle,
} from "@/lib/format";
import { getArchiveData, saveBlogPost } from "@/lib/store";
import type { BlogPost } from "@/types/blog";

export async function POST(request: Request) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      title?: string;
      summary?: string;
      contentHtml?: string;
      contentJson?: Record<string, unknown>;
      coverImage?: string | null;
      publishedDate?: string;
      year?: number;
      tags?: string[];
    };

    const title = body.title?.trim() ?? "";
    const contentHtml = body.contentHtml?.trim() ?? "";
    const publishedDate =
      body.publishedDate?.trim() || new Date().toISOString().slice(0, 10);
    const year = Number(body.year) || Number(publishedDate.slice(0, 4));

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    if (!contentHtml || contentHtml === "<p></p>") {
      return NextResponse.json(
        { error: "Blog content cannot be empty." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: "Invalid year." }, { status: 400 });
    }

    const { posts } = await getArchiveData();
    const existing = body.id ? posts.find((p) => p.id === body.id) : undefined;

    let slug = existing?.slug;
    if (!slug) {
      const baseSlug = slugifyTitle(title) || `post-${Date.now()}`;
      const candidate = `${baseSlug}-${year}`;
      const collision = posts.some((p) => p.slug === candidate);
      slug = collision
        ? `${candidate}-${crypto.randomBytes(2).toString("hex")}`
        : candidate;
    }

    const summary =
      body.summary?.trim() || extractPlainTextExcerpt(contentHtml, 160);
    const coverImage =
      body.coverImage !== undefined
        ? body.coverImage
        : extractFirstImageFromHtml(contentHtml);
    const tags = Array.from(
      new Set((body.tags ?? []).map(normalizeTag).filter(Boolean))
    );

    const now = new Date().toISOString();
    const post: BlogPost = {
      id: existing?.id ?? crypto.randomUUID(),
      slug,
      title,
      summary,
      contentHtml,
      contentJson: body.contentJson,
      coverImage,
      publishedDate,
      year,
      tags,
      likes: existing?.likes ?? 0,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const saved = await saveBlogPost(post);
    return NextResponse.json({ post: saved });
  } catch {
    return NextResponse.json(
      { error: "Failed to save blog post." },
      { status: 500 }
    );
  }
}
