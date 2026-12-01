import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/lib/store";
import { formatOrdinalDate } from "@/lib/format";

export const runtime = "nodejs";
export const alt = "Technical blog preview card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  const title = post?.title ?? "Technical Write-Up";
  const summary =
    post?.summary ??
    "Engineering notes and deep-dives by Soumya Sagar Nayak.";
  const dateLabel = post ? formatOrdinalDate(post.publishedDate) : "Archive";
  const tags = post?.tags?.slice(0, 4) ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#2b2622",
          color: "#f7f5f0",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #3f3a36",
            paddingBottom: "24px",
          }}
        >
          <span style={{ fontSize: "24px", fontWeight: 500, color: "#f7f5f0" }}>
            Soum / Blogs
          </span>
          <span style={{ fontSize: "20px", color: "#aea69c" }}>
            {dateLabel}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            backgroundColor: "#383330",
            border: "1px solid #3f3a36",
            borderRadius: "6px",
            padding: "40px 44px",
          }}
        >
          <div
            style={{
              fontSize: "48px",
              fontWeight: 400,
              lineHeight: 1.15,
              letterSpacing: "-1.2px",
              color: "#f7f5f0",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.4,
              color: "#c9c0ad",
            }}
          >
            {summary}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "10px" }}>
            {tags.map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: "18px",
                  color: "#dad2c1",
                  backgroundColor: "#383330",
                  border: "1px solid #3f3a36",
                  borderRadius: "3px",
                  padding: "6px 12px",
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
          <span style={{ fontSize: "20px", color: "#aea69c" }}>
            Soumya Sagar Nayak
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
