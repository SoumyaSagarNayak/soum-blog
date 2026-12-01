import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BlogActionsBar } from "@/components/BlogActionsBar";
import { ArticleReader } from "@/components/ArticleReader";
import { getPostBySlug } from "@/lib/store";
import {
  calculateReadTime,
  extractTocAndInjectIds,
  formatOrdinalDate,
} from "@/lib/format";

export const dynamic = "force-dynamic";

interface BlogPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return {
      title: "Post Not Found",
      description: "The requested technical blog post could not be found.",
    };
  }

  const hasHttpCover =
    post.coverImage &&
    (post.coverImage.startsWith("https://") ||
      post.coverImage.startsWith("http://"));

  const ogImageUrl = hasHttpCover
    ? post.coverImage!
    : `/blog/${post.slug}/opengraph-image`;

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const canonicalUrl = `${siteBase}/blog/${post.slug}`;

  return {
    title: post.title,
    description: post.summary,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      publishedTime: post.publishedDate,
      tags: post.tags,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.summary,
      images: [ogImageUrl],
    },
  };
}

export default async function BlogPage({ params }: BlogPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const { htmlWithIds, toc } = extractTocAndInjectIds(post.contentHtml);
  const readTime = calculateReadTime(post.contentHtml);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 px-4 py-8 pb-20 sm:px-6 sm:py-10 sm:pb-24">
        <article className="max-w-[1040px] mx-auto min-w-0 overflow-x-hidden">
          <div className="mb-[var(--sp-xl)]">
            <Link
              href={`/year/${post.year}`}
              className="inline-flex items-center gap-1.5 font-mono-code text-[13px] leading-[18px] text-[var(--body)] hover:text-[var(--ink)] no-underline transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to {post.year}</span>
            </Link>
          </div>

          <header className="pb-[var(--sp-2xl)] mb-[var(--sp-2xl)] border-b border-[var(--hairline)]">
            <div className="flex flex-wrap items-center gap-2.5 mb-[var(--sp-md)]">
              <time
                dateTime={post.publishedDate}
                className="font-mono-code text-[13px] leading-[18px] text-[var(--mute)]"
              >
                {formatOrdinalDate(post.publishedDate)}
              </time>
              <span className="font-mono-code text-[13px] text-[var(--mute)]">
                · {post.year} · {readTime}
              </span>
            </div>

            <h1
              className="text-[var(--ink)] mb-[var(--sp-lg)] break-words"
              style={{
                fontSize: "clamp(28px, 4.5vw, 48px)",
                fontWeight: 400,
                lineHeight: 1.12,
                letterSpacing: "-1.2px",
              }}
            >
              {post.title}
            </h1>

            <p className="text-[var(--body)] text-[17px] sm:text-[18px] leading-[26px] sm:leading-[28px] mb-[var(--sp-xl)] max-w-3xl">
              {post.summary}
            </p>

            {post.coverImage && (
              <div className="mb-[var(--sp-xl)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full max-h-[420px] object-cover border border-[var(--hairline)]"
                  style={{ borderRadius: "var(--r-md)" }}
                />
              </div>
            )}

            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-[var(--sp-xl)]">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/year/${post.year}`}
                    className="font-mono-code text-[12px] leading-[16px] text-[var(--body-strong)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] no-underline transition-colors"
                    style={{
                      padding: "2px 8px",
                      borderRadius: "var(--r-sm)",
                    }}
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}

            <BlogActionsBar post={post} />
          </header>

          <ArticleReader htmlWithIds={htmlWithIds} toc={toc} />
        </article>
      </main>
    </div>
  );
}
