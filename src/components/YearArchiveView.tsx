"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Folder,
  Heart,
  Lock,
  LockOpen,
  Pencil,
  PenLine,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { UnlockModal } from "./UnlockModal";
import { NewYearModal } from "./NewYearModal";
import { DeleteYearModal } from "./DeleteYearModal";
import { RichEditorModal } from "./RichEditorModal";
import { calculateReadTime, formatShortDate } from "@/lib/format";
import type { BlogPost } from "@/types/blog";

interface YearArchiveViewProps {
  year: number;
  initialYears: number[];
  initialPosts: BlogPost[];
  initialIsOwner: boolean;
}

export function YearArchiveView({
  year,
  initialYears,
  initialPosts,
  initialIsOwner,
}: YearArchiveViewProps) {
  const router = useRouter();
  const [years, setYears] = useState<number[]>(initialYears);
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [isOwner, setIsOwner] = useState<boolean>(initialIsOwner);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const [unlockOpen, setUnlockOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteYearOpen, setDeleteYearOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "u") {
        e.preventDefault();
        if (isOwner) {
          handleLock();
        } else {
          setUnlockOpen(true);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOwner]);

  async function handleLock() {
    await fetch("/api/auth/lock", { method: "POST" }).catch(() => {});
    setIsOwner(false);
    setConfirmDeleteId(null);
  }

  async function handleDeletePost(post: BlogPost) {
    if (confirmDeleteId !== post.id) {
      setConfirmDeleteId(post.id);
      return;
    }
    setDeletingId(post.id);
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
      }
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  const yearPosts = useMemo(() => {
    return posts
      .filter((p) => p.year === year)
      .sort((a, b) => {
        const diff = b.publishedDate.localeCompare(a.publishedDate);
        return diff !== 0 ? diff : b.createdAt.localeCompare(a.createdAt);
      });
  }, [posts, year]);

  const yearTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of yearPosts) {
      for (const t of p.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [yearPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearPosts.filter((p) => {
      if (activeTag && !p.tags.includes(activeTag)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [yearPosts, activeTag, searchQuery]);

  const sortedYears = useMemo(
    () => Array.from(new Set(years)).sort((a, b) => b - a),
    [years]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar isOwner={isOwner} onLock={handleLock} />

      <main className="flex-1 px-4 py-8 pb-20 sm:px-6 sm:py-12">
        <div className="max-w-[1200px] mx-auto">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 font-mono-code text-[13px] text-[var(--mute)] mb-6"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[var(--body)] hover:text-[var(--ink)] no-underline transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <span>/</span>
            <span className="text-[var(--ink)]">{year}</span>
          </nav>

          {/* Year Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--hairline)]">
            <div className="flex items-baseline gap-3">
              <h1 className="text-[var(--ink)] text-[32px] sm:text-[40px] font-normal leading-tight tracking-[-1px] inline-flex items-center gap-3">
                <Folder className="w-6 h-6 text-[var(--mute)]" />
                <span>{year}</span>
              </h1>
              <span className="font-mono-code text-[13px] text-[var(--mute)]">
                · {yearPosts.length} {yearPosts.length === 1 ? "post" : "posts"}
              </span>
            </div>

            {isOwner && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRenameOpen(true)}
                  className="inline-flex items-center gap-1 font-mono-code text-[12px] border border-[var(--hairline)] text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--mute)] bg-[var(--canvas-soft)] cursor-pointer transition-colors"
                  style={{ padding: "6px 10px", borderRadius: "var(--r-sm)" }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Rename</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteYearOpen(true)}
                  className="inline-flex items-center gap-1 font-mono-code text-[12px] border border-[var(--hairline)] text-[var(--mute)] hover:text-[#e07a7a] hover:border-[#e07a7a] bg-[var(--canvas-soft)] cursor-pointer transition-colors"
                  style={{ padding: "6px 10px", borderRadius: "var(--r-sm)" }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Year</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[var(--primary)] text-[var(--on-primary)] text-[14px] font-medium cursor-pointer hover:opacity-90 transition-opacity"
                  style={{
                    padding: "var(--sp-sm) var(--sp-lg)",
                    borderRadius: "var(--r-sm)",
                  }}
                >
                  <PenLine className="w-4 h-4" />
                  <span>+ Write Blog</span>
                </button>
              </div>
            )}
          </div>

          {/* Search & Tag Filter */}
          <div className="space-y-3 mb-8">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[var(--mute)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${year} posts...`}
                className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] placeholder:text-[var(--mute)] border border-[var(--hairline)] focus:border-[var(--mute)] outline-none text-[14px]"
                style={{
                  padding: "var(--sp-sm) var(--sp-xl) var(--sp-sm) 36px",
                  borderRadius: "var(--r-sm)",
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {yearTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeTag && (
                  <button
                    type="button"
                    onClick={() => setActiveTag(null)}
                    className="font-mono-code text-[12px] text-[var(--on-primary)] bg-[var(--primary)] inline-flex items-center gap-1 cursor-pointer"
                    style={{ padding: "2px 8px", borderRadius: "var(--r-sm)" }}
                  >
                    <span>#{activeTag}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {yearTags
                  .filter(([t]) => t !== activeTag)
                  .map(([tag, count]) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setActiveTag(tag)}
                      className="font-mono-code text-[12px] text-[var(--body)] hover:text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] cursor-pointer transition-colors"
                      style={{ padding: "2px 8px", borderRadius: "var(--r-sm)" }}
                    >
                      #{tag} ({count})
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Minimal Vertical List View (Date left, Content right) */}
          {filteredPosts.length === 0 ? (
            <div
              className="border border-[var(--hairline)] bg-[var(--canvas-soft)]/50"
              style={{ borderRadius: "var(--r-md)", padding: "var(--sp-2xl)" }}
            >
              <p className="font-mono-code text-[13px] text-[var(--mute)]">
                {searchQuery || activeTag
                  ? "No matching posts found in this year."
                  : `No posts published in ${year} yet.`}
              </p>
            </div>
          ) : (
            <div className="border-t border-[var(--hairline)]">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="group border-b border-[var(--hairline)] py-5 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-8 hover:bg-[var(--canvas-soft)]/25 transition-colors px-2 -mx-2"
                  style={{ borderRadius: "var(--r-sm)" }}
                >
                  {/* Date on the left */}
                  <div className="sm:w-36 shrink-0 pt-0.5 flex items-center gap-3 sm:block">
                    <time
                      dateTime={post.publishedDate}
                      className="font-mono-code text-[13px] leading-[20px] text-[var(--mute)] block"
                    >
                      {formatShortDate(post.publishedDate)}
                    </time>
                    <span className="font-mono-code text-[12px] text-[var(--mute)] sm:mt-1 inline-block">
                      {calculateReadTime(post.contentHtml)}
                    </span>
                  </div>

                  {/* Title + 1-line summary + Hashtags on the right */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="block no-underline"
                    >
                      <h2 className="text-[var(--ink)] text-[18px] sm:text-[20px] font-medium leading-[26px] tracking-[-0.3px] group-hover:text-[var(--primary)] inline-flex items-center gap-1.5">
                        <span>{post.title}</span>
                        <ArrowUpRight className="w-4 h-4 text-[var(--mute)] group-hover:text-[var(--ink)] shrink-0 transition-colors" />
                      </h2>
                      <p className="text-[var(--body)] text-[14px] sm:text-[15px] leading-[22px] mt-1 line-clamp-1">
                        {post.summary}
                      </p>
                    </Link>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {post.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setActiveTag(tag)}
                          className="font-mono-code text-[12px] text-[var(--body-strong)] hover:text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] hover:border-[var(--mute)] cursor-pointer transition-colors"
                          style={{
                            padding: "1px 7px",
                            borderRadius: "var(--r-sm)",
                          }}
                        >
                          #{tag}
                        </button>
                      ))}
                      {(post.likes ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1 font-mono-code text-[12px] text-[var(--mute)] ml-1">
                          <Heart className="w-3 h-3 fill-current" />
                          <span>{post.likes}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPost(post);
                          setEditorOpen(true);
                        }}
                        className="inline-flex items-center gap-1 font-mono-code text-[12px] border border-[var(--hairline)] text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--mute)] bg-[var(--canvas-soft)] cursor-pointer transition-colors"
                        style={{
                          padding: "4px 8px",
                          borderRadius: "var(--r-sm)",
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        disabled={deletingId === post.id}
                        className={`inline-flex items-center gap-1 font-mono-code text-[12px] border cursor-pointer transition-colors ${
                          confirmDeleteId === post.id
                            ? "border-[#e07a7a] text-[#e07a7a] bg-[var(--canvas-soft)]"
                            : "border-[var(--hairline)] text-[var(--mute)] hover:text-[#e07a7a] hover:border-[#e07a7a] bg-[var(--canvas-soft)]"
                        }`}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "var(--r-sm)",
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {deletingId === post.id
                            ? "..."
                            : confirmDeleteId === post.id
                            ? "Confirm?"
                            : "Delete"}
                        </span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--hairline)] bg-[var(--canvas)] px-4 py-8 sm:px-6">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <p className="text-[var(--mute)] text-[13px] font-mono-code">
            © {new Date().getFullYear()} Soumya Sagar Nayak
          </p>
          <button
            type="button"
            onClick={() => (isOwner ? handleLock() : setUnlockOpen(true))}
            className="text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer p-1.5"
            style={{ borderRadius: "var(--r-full)" }}
            aria-label={isOwner ? "Lock owner mode" : "Owner unlock"}
            title={
              isOwner
                ? "Lock session (Ctrl+Shift+U)"
                : "Owner unlock (Ctrl+Shift+U)"
            }
          >
            {isOwner ? (
              <LockOpen className="w-4 h-4 text-[var(--primary)]" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
          </button>
        </div>
      </footer>

      <UnlockModal
        open={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onUnlocked={() => setIsOwner(true)}
      />

      <NewYearModal
        open={renameOpen}
        existingYears={years}
        editingYear={year}
        onClose={() => setRenameOpen(false)}
        onSaved={({ renamedTo }) => {
          if (renamedTo && renamedTo !== year) {
            router.push(`/year/${renamedTo}`);
            router.refresh();
          }
        }}
      />

      <DeleteYearModal
        year={deleteYearOpen ? year : null}
        postsCount={yearPosts.length}
        otherYears={sortedYears.filter((y) => y !== year)}
        onClose={() => setDeleteYearOpen(false)}
        onDeleted={() => {
          router.push("/");
          router.refresh();
        }}
      />

      <RichEditorModal
        open={editorOpen}
        years={sortedYears}
        defaultYear={year}
        editingPost={editingPost}
        onClose={() => setEditorOpen(false)}
        onSaved={(saved) => {
          setYears((prev) =>
            Array.from(new Set([...prev, saved.year])).sort((a, b) => b - a)
          );
          setPosts((prev) => {
            const exists = prev.some((p) => p.id === saved.id);
            return exists
              ? prev.map((p) => (p.id === saved.id ? saved : p))
              : [saved, ...prev];
          });
        }}
      />
    </div>
  );
}
