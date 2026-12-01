"use client";

import { useState, useEffect } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Heart,
  Share2,
  Smartphone,
  X,
} from "lucide-react";
import { exportPostAsDocx, exportPostAsPdf } from "@/lib/exportPost";
import { formatOrdinalDate } from "@/lib/format";
import type { BlogPost } from "@/types/blog";

interface BlogActionsBarProps {
  post: BlogPost;
}

const LIKED_STORAGE_KEY = "soum_liked_posts";

export function BlogActionsBar({ post }: BlogActionsBarProps) {
  const [likes, setLikes] = useState<number>(post.likes ?? 0);
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
    try {
      const raw = localStorage.getItem(LIKED_STORAGE_KEY);
      if (raw) {
        const ids = JSON.parse(raw) as string[];
        if (Array.isArray(ids) && ids.includes(post.id)) {
          setLiked(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [post.id]);

  useEffect(() => {
    if (!shareOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setShareOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shareOpen]);

  function getExactPostUrl(): string {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/blog/${post.slug}`;
    }
    const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    return `${base.replace(/\/$/, "")}/blog/${post.slug}`;
  }

  function getDisplayHost(): string {
    if (typeof window !== "undefined") {
      return window.location.host;
    }
    try {
      const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      return new URL(base).host;
    } catch {
      return "soum-blogs";
    }
  }

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }

  async function handleToggleLike() {
    if (liking) return;
    const nextLiked = !liked;
    const action = nextLiked ? "like" : "unlike";

    setLiked(nextLiked);
    setLikes((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));
    setLiking(true);

    try {
      const raw = localStorage.getItem(LIKED_STORAGE_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      const nextIds = nextLiked
        ? Array.from(new Set([...ids, post.id]))
        : ids.filter((id) => id !== post.id);
      localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore storage errors
    }

    try {
      const res = await fetch(`/api/posts/${post.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const data = (await res.json()) as { likes?: number };
        if (typeof data.likes === "number") {
          setLikes(data.likes);
        }
      }
    } finally {
      setLiking(false);
    }
  }

  async function handleCopy() {
    const exactUrl = getExactPostUrl();
    try {
      await navigator.clipboard.writeText(exactUrl);
      setCopied(true);
      showToast("Article link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Unable to copy link");
    }
  }

  async function handleNativeShare() {
    if (!canNativeShare) return;
    const exactUrl = getExactPostUrl();
    try {
      await navigator.share({
        title: post.title,
        text: post.summary,
        url: exactUrl,
      });
    } catch {
      // Cancelled
    }
  }

  function openShareWindow(target: "whatsapp" | "linkedin" | "x") {
    const exactUrl = getExactPostUrl();
    const encodedUrl = encodeURIComponent(exactUrl);
    const shareUrls: Record<typeof target, string> = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(
        `${post.title}\n\n${exactUrl}`
      )}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        post.title
      )}&url=${encodedUrl}`,
    };
    window.open(shareUrls[target], "_blank", "noopener,noreferrer");
  }

  async function handleDownloadPdf() {
    setExportingPdf(true);
    try {
      await exportPostAsPdf(post);
      showToast("PDF downloaded");
    } catch {
      showToast("Failed to generate PDF");
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleDownloadDocx() {
    setExportingDocx(true);
    try {
      await exportPostAsDocx(post);
      showToast("Word document downloaded");
    } catch {
      showToast("Failed to generate .docx");
    } finally {
      setExportingDocx(false);
    }
  }

  const hasHttpCover =
    post.coverImage &&
    (post.coverImage.startsWith("https://") ||
      post.coverImage.startsWith("http://"));

  const previewImageSrc = hasHttpCover
    ? post.coverImage!
    : `/blog/${post.slug}/opengraph-image`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 sm:gap-[var(--sp-sm)]">
        <button
          type="button"
          onClick={handleToggleLike}
          aria-pressed={liked}
          className={`inline-flex items-center gap-1.5 border text-[14px] font-medium leading-[20px] cursor-pointer transition-colors min-h-[38px] ${
            liked
              ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]"
              : "bg-[var(--canvas-soft)] text-[var(--ink)] border-[var(--hairline)] hover:border-[var(--mute)]"
          }`}
          style={{
            padding: "var(--sp-sm) var(--sp-md)",
            borderRadius: "var(--r-sm)",
          }}
        >
          <Heart
            className={`w-4 h-4 ${
              liked ? "fill-current" : "text-[var(--mute)]"
            }`}
          />
          <span className="font-mono-code text-[13px]">{likes}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={exportingPdf}
          className="inline-flex items-center gap-1.5 bg-[var(--primary)] text-[var(--on-primary)] text-[14px] font-medium leading-[20px] cursor-pointer hover:opacity-90 disabled:opacity-50 transition-opacity min-h-[38px]"
          style={{
            padding: "var(--sp-sm) var(--sp-lg)",
            borderRadius: "var(--r-sm)",
          }}
        >
          <Download className="w-4 h-4" />
          <span>{exportingPdf ? "Generating PDF…" : "Download as PDF"}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadDocx}
          disabled={exportingDocx}
          className="inline-flex items-center gap-1.5 bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] hover:border-[var(--mute)] text-[14px] font-medium leading-[20px] cursor-pointer disabled:opacity-50 transition-colors min-h-[38px]"
          style={{
            padding: "var(--sp-sm) var(--sp-lg)",
            borderRadius: "var(--r-sm)",
          }}
        >
          <FileText className="w-4 h-4 text-[var(--mute)]" />
          <span>
            {exportingDocx ? "Generating .docx…" : "Download as Word (.docx)"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="inline-flex items-center gap-1.5 bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] hover:border-[var(--mute)] text-[14px] font-medium leading-[20px] cursor-pointer transition-colors min-h-[38px]"
          style={{
            padding: "var(--sp-sm) var(--sp-lg)",
            borderRadius: "var(--r-sm)",
          }}
        >
          <Share2 className="w-4 h-4 text-[var(--mute)]" />
          <span>Share</span>
        </button>
      </div>

      {/* Share Modal */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setShareOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--canvas)] border border-[var(--hairline)]"
            style={{ borderRadius: "var(--r-md)", padding: "var(--sp-xl)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-[var(--sp-lg)]">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[var(--mute)]" />
                <h2
                  id="share-modal-title"
                  className="text-[var(--ink)] text-[16px] font-medium leading-[24px]"
                >
                  Share Article
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer p-1"
                aria-label="Close share modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="font-mono-code text-[11px] uppercase tracking-wide text-[var(--mute)] mb-2">
              Social Link Card Preview
            </p>
            <div
              className="border border-[var(--hairline)] bg-[var(--canvas-soft)] overflow-hidden mb-[var(--sp-xl)]"
              style={{ borderRadius: "var(--r-md)" }}
            >
              <div className="w-full aspect-[1200/630] bg-[var(--canvas)] border-b border-[var(--hairline)] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewImageSrc}
                  alt={post.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div style={{ padding: "var(--sp-md) var(--sp-lg)" }}>
                <p className="font-mono-code text-[11px] text-[var(--mute)] mb-1">
                  {getDisplayHost()} · {formatOrdinalDate(post.publishedDate)}
                </p>
                <p className="text-[var(--ink)] text-[15px] font-medium leading-[20px] line-clamp-1">
                  {post.title}
                </p>
                <p className="text-[var(--body)] text-[13px] leading-[18px] mt-1 line-clamp-2">
                  {post.summary}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-[var(--sp-lg)]">
              <input
                type="text"
                readOnly
                value={getExactPostUrl()}
                aria-label="Exact Article URL"
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className="flex-1 min-w-0 bg-[var(--canvas-soft)] text-[var(--body)] border border-[var(--hairline)] outline-none font-mono-code text-[12px] leading-[18px]"
                style={{
                  padding: "var(--sp-sm) var(--sp-md)",
                  borderRadius: "var(--r-sm)",
                }}
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 bg-[var(--primary)] text-[var(--on-primary)] text-[13px] font-medium leading-[18px] cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                style={{
                  padding: "var(--sp-sm) var(--sp-md)",
                  borderRadius: "var(--r-sm)",
                }}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openShareWindow("linkedin")}
                className="font-mono-code text-[12px] leading-[16px] text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] cursor-pointer transition-colors"
                style={{
                  padding: "var(--sp-sm) var(--sp-md)",
                  borderRadius: "var(--r-sm)",
                }}
              >
                LinkedIn
              </button>
              <button
                type="button"
                onClick={() => openShareWindow("whatsapp")}
                className="font-mono-code text-[12px] leading-[16px] text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] cursor-pointer transition-colors"
                style={{
                  padding: "var(--sp-sm) var(--sp-md)",
                  borderRadius: "var(--r-sm)",
                }}
              >
                WhatsApp
              </button>
              <button
                type="button"
                onClick={() => openShareWindow("x")}
                className="font-mono-code text-[12px] leading-[16px] text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] cursor-pointer transition-colors"
                style={{
                  padding: "var(--sp-sm) var(--sp-md)",
                  borderRadius: "var(--r-sm)",
                }}
              >
                X (Twitter)
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1.5 font-mono-code text-[12px] leading-[16px] text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] cursor-pointer transition-colors sm:ml-auto"
                  style={{
                    padding: "var(--sp-sm) var(--sp-md)",
                    borderRadius: "var(--r-sm)",
                  }}
                >
                  <Smartphone className="w-3.5 h-3.5 text-[var(--mute)]" />
                  <span>Device Share</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex items-center gap-2 bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] font-mono-code text-[13px] leading-[18px]"
          style={{
            padding: "var(--sp-sm) var(--sp-md)",
            borderRadius: "var(--r-md)",
          }}
        >
          <Check className="w-4 h-4 text-[var(--primary)] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
