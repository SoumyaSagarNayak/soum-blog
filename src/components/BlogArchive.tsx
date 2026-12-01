"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  Folder,
  FolderPlus,
  Heart,
  Lock,
  LockOpen,
  Pencil,
  PenLine,
  Trash2,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { UnlockModal } from "./UnlockModal";
import { NewYearModal } from "./NewYearModal";
import { DeleteYearModal } from "./DeleteYearModal";
import { RichEditorModal } from "./RichEditorModal";
import { calculateReadTime, formatShortDate } from "@/lib/format";
import type { BlogPost } from "@/types/blog";

interface BlogArchiveProps {
  initialYears: number[];
  initialPosts: BlogPost[];
  initialIsOwner: boolean;
  initialVisits: number;
}

export function BlogArchive({
  initialYears,
  initialPosts,
  initialIsOwner,
  initialVisits,
}: BlogArchiveProps) {
  const [years, setYears] = useState<number[]>(initialYears);
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [isOwner, setIsOwner] = useState<boolean>(initialIsOwner);
  const [visits, setVisits] = useState<number>(initialVisits);

  const [unlockOpen, setUnlockOpen] = useState(false);
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [editingYear, setEditingYear] = useState<number | null>(null);
  const [deletingYearTarget, setDeletingYearTarget] = useState<number | null>(
    null
  );

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorDefaultYear, setEditorDefaultYear] = useState<number>(
    initialYears[0] ?? new Date().getFullYear()
  );
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const hasRecordedVisit = useRef(false);

  useEffect(() => {
    if (hasRecordedVisit.current) return;
    hasRecordedVisit.current = true;
    fetch("/api/visits", { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { visits?: number } | null) => {
        if (d && typeof d.visits === "number") {
          setVisits(d.visits);
        }
      })
      .catch(() => {});
  }, []);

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
    await fetch("/api/auth/lock", { method: "POST" }).catch(() => { });
    setIsOwner(false);
    setConfirmDeleteId(null);
  }

  function openNewPost(year: number) {
    setEditingPost(null);
    setEditorDefaultYear(year);
    setEditorOpen(true);
  }

  function openEditPost(post: BlogPost) {
    setEditingPost(post);
    setEditorDefaultYear(post.year);
    setEditorOpen(true);
  }

  function handlePostSaved(saved: BlogPost) {
    setYears((prev) =>
      Array.from(new Set([...prev, saved.year])).sort((a, b) => b - a)
    );
    setPosts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      if (exists) {
        return prev.map((p) => (p.id === saved.id ? saved : p));
      }
      return [saved, ...prev];
    });
  }

  async function handleDeletePost(post: BlogPost) {
    if (confirmDeleteId !== post.id) {
      setConfirmDeleteId(post.id);
      return;
    }

    setDeletingId(post.id);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
      }
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  const sortedYears = useMemo(
    () => Array.from(new Set(years)).sort((a, b) => b - a),
    [years]
  );

  const postsByYear = useMemo(() => {
    const map = new Map<number, BlogPost[]>();
    for (const y of sortedYears) {
      map.set(y, []);
    }
    for (const p of posts) {
      const list = map.get(p.year) ?? [];
      list.push(p);
      map.set(p.year, list);
    }
    for (const [year, list] of map.entries()) {
      list.sort((a, b) => {
        const dateDiff = b.publishedDate.localeCompare(a.publishedDate);
        if (dateDiff !== 0) return dateDiff;
        return b.createdAt.localeCompare(a.createdAt);
      });
      map.set(year, list);
    }
    return map;
  }, [sortedYears, posts]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar isOwner={isOwner} onLock={handleLock} />

      <main className="flex-1">
        {/* Compact Hero Band */}
        <section className="border-b border-[var(--hairline)] px-4 py-10 sm:px-6 sm:py-12">
          <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <p className="font-mono-code text-[12px] leading-[16px] text-[var(--mute)] uppercase tracking-wide">
                  Technical Writing
                </p>
                <span className="font-mono-code text-[12px] leading-[16px] text-[var(--mute)]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-code text-[12px] leading-[16px] text-[var(--body)] bg-[var(--canvas-soft)] border border-[var(--hairline)] px-2 py-0.5 rounded-[var(--r-sm)]">
                  <Eye className="w-3 h-3 text-[var(--mute)]" />
                  <span>Viewers: {visits.toLocaleString()}</span>
                </span>
              </div>
              <h1
                className="text-[var(--ink)] mb-3"
                style={{
                  fontSize: "clamp(36px, 5vw, 56px)",
                  fontWeight: 400,
                  lineHeight: 1.08,
                  letterSpacing: "-1.4px",
                }}
              >
                Engineering{" "}
                <span
                  className="font-editorial italic font-normal"
                  style={{ letterSpacing: "-0.4px" }}
                >
                  notes
                </span>{" "}
                &amp; deep-dives.
              </h1>
              <p className="text-[var(--body)] text-[16px] leading-[24px] max-w-xl">
                Compact, year-organized technical write-ups — click any year
                folder to browse all articles.
              </p>
            </div>

            {isOwner && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingYear(null);
                    setYearModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 border border-[var(--hairline)] hover:border-[var(--mute)] bg-[var(--canvas-soft)] text-[var(--ink)] text-[14px] font-medium leading-[20px] cursor-pointer transition-colors"
                  style={{
                    padding: "var(--sp-sm) var(--sp-lg)",
                    borderRadius: "var(--r-sm)",
                  }}
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>+ Add Year</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openNewPost(sortedYears[0] ?? new Date().getFullYear())
                  }
                  className="inline-flex items-center gap-1.5 bg-[var(--primary)] text-[var(--on-primary)] text-[14px] font-medium leading-[20px] cursor-pointer hover:opacity-90 transition-opacity"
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
        </section>

        {/* Compact Year Folders (Max 5 recent cards per year) */}
        <section className="px-4 py-8 pb-20 sm:px-6 sm:py-10 sm:pb-24">
          <div className="max-w-[1200px] mx-auto space-y-10">
            {sortedYears.length === 0 ? (
              <div
                className="border border-[var(--hairline)] bg-[var(--canvas-soft)] text-center"
                style={{ borderRadius: "var(--r-md)", padding: "var(--sp-2xl)" }}
              >
                <p className="text-[var(--body)] text-[15px]">
                  No year folders yet.
                </p>
              </div>
            ) : (
              sortedYears.map((year) => {
                const yearPosts = postsByYear.get(year) ?? [];
                const recentFive = yearPosts.slice(0, 5);

                return (
                  <section key={year} aria-labelledby={`year-heading-${year}`}>
                    {/* Clickable Year Folder Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <Link
                          id={`year-heading-${year}`}
                          href={`/year/${year}`}
                          className="group inline-flex items-center gap-2.5 no-underline text-[var(--ink)] hover:text-[var(--primary)] transition-colors"
                        >
                          <Folder className="w-4 h-4 text-[var(--mute)] group-hover:text-[var(--ink)] transition-colors" />
                          <span className="text-[20px] sm:text-[22px] font-medium leading-[28px] tracking-[-0.4px]">
                            {year}
                          </span>
                          <span className="font-mono-code text-[12px] text-[var(--mute)] bg-[var(--canvas-soft)] border border-[var(--hairline)] px-2 py-0.5 rounded-[var(--r-sm)]">
                            {yearPosts.length}{" "}
                            {yearPosts.length === 1 ? "post" : "posts"}
                          </span>
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isOwner && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingYear(year);
                                setYearModalOpen(true);
                              }}
                              className="p-1.5 border border-[var(--hairline)] text-[var(--mute)] hover:text-[var(--ink)] hover:border-[var(--mute)] bg-[var(--canvas-soft)] cursor-pointer transition-colors"
                              style={{ borderRadius: "var(--r-sm)" }}
                              title={`Rename ${year}`}
                              aria-label={`Rename ${year}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingYearTarget(year)}
                              className="p-1.5 border border-[var(--hairline)] text-[var(--mute)] hover:text-[#e07a7a] hover:border-[#e07a7a] bg-[var(--canvas-soft)] cursor-pointer transition-colors"
                              style={{ borderRadius: "var(--r-sm)" }}
                              title={`Delete ${year}`}
                              aria-label={`Delete ${year}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openNewPost(year)}
                              className="inline-flex items-center gap-1 font-mono-code text-[12px] border border-[var(--hairline)] hover:border-[var(--mute)] bg-[var(--canvas-soft)] text-[var(--ink)] cursor-pointer transition-colors"
                              style={{
                                padding: "4px 10px",
                                borderRadius: "var(--r-sm)",
                              }}
                            >
                              <PenLine className="w-3 h-3" />
                              <span>+ Write</span>
                            </button>
                          </>
                        )}

                        <Link
                          href={`/year/${year}`}
                          className="inline-flex items-center gap-1 font-mono-code text-[12px] text-[var(--body)] hover:text-[var(--ink)] no-underline transition-colors ml-1"
                        >
                          <span>View all</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* 5 Most Recent Compact Cards (Horizontal swipeable on mobile, 5-col row on desktop) */}
                    {recentFive.length === 0 ? (
                      <div
                        className="border border-[var(--hairline)] bg-[var(--canvas-soft)]/40"
                        style={{
                          borderRadius: "var(--r-md)",
                          padding: "var(--sp-lg)",
                        }}
                      >
                        <p className="font-mono-code text-[12px] text-[var(--mute)]">
                          No posts in {year} yet.
                        </p>
                      </div>
                    ) : (
                      <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0">
                        {recentFive.map((post) => (
                          <article
                            key={post.id}
                            className="group relative shrink-0 w-[260px] sm:w-[270px] lg:w-auto snap-start flex flex-col justify-between border border-[var(--hairline)] hover:border-[var(--mute)] bg-[var(--canvas-soft)] transition-colors"
                            style={{
                              borderRadius: "var(--r-md)",
                              padding: "var(--sp-lg)",
                            }}
                          >
                            <Link
                              href={`/blog/${post.slug}`}
                              className="block no-underline flex-1"
                            >
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <time
                                  dateTime={post.publishedDate}
                                  className="font-mono-code text-[11px] text-[var(--mute)]"
                                >
                                  {formatShortDate(post.publishedDate)}
                                </time>
                                {(post.likes ?? 0) > 0 && (
                                  <span className="inline-flex items-center gap-0.5 font-mono-code text-[11px] text-[var(--mute)]">
                                    <Heart className="w-2.5 h-2.5 fill-current" />
                                    <span>{post.likes}</span>
                                  </span>
                                )}
                              </div>

                              <h3 className="text-[var(--ink)] text-[15px] font-medium leading-[21px] tracking-[-0.2px] group-hover:text-[var(--primary)] line-clamp-2 mb-3">
                                {post.title}
                              </h3>
                            </Link>

                            <div className="pt-2 border-t border-[var(--hairline)]/70 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                                <span className="font-mono-code text-[11px] text-[var(--mute)] shrink-0">
                                  {calculateReadTime(post.contentHtml)}
                                </span>
                                {post.tags.slice(0, 2).map((tag) => (
                                  <span
                                    key={tag}
                                    className="font-mono-code text-[11px] text-[var(--body)] bg-[var(--canvas)] border border-[var(--hairline)] px-1.5 py-0.5 truncate"
                                    style={{ borderRadius: "var(--r-xs)" }}
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>

                              {isOwner && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditPost(post)}
                                    className="p-1 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                                    title="Edit post"
                                    aria-label="Edit post"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePost(post)}
                                    disabled={deletingId === post.id}
                                    className={`p-1 cursor-pointer ${confirmDeleteId === post.id
                                      ? "text-[#e07a7a]"
                                      : "text-[var(--mute)] hover:text-[#e07a7a]"
                                      }`}
                                    title={
                                      confirmDeleteId === post.id
                                        ? "Click again to confirm delete"
                                        : "Delete post"
                                    }
                                    aria-label="Delete post"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* Footer with subtle Owner Lock Icon */}
      <footer className="border-t border-[var(--hairline)] bg-[var(--canvas)] px-4 py-8 sm:px-6">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <p className="text-[var(--mute)] text-[13px] leading-[18px] font-mono-code">
            Soumya Sagar Nayak
          </p>

          <button
            type="button"
            onClick={() => (isOwner ? handleLock() : setUnlockOpen(true))}
            className="text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer p-1.5"
            style={{ borderRadius: "var(--r-full)" }}
            aria-label={isOwner ? "Lock session" : "Owner unlock"}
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

      {/* Modals */}
      <UnlockModal
        open={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onUnlocked={() => setIsOwner(true)}
      />

      <NewYearModal
        open={yearModalOpen}
        existingYears={years}
        editingYear={editingYear}
        onClose={() => {
          setYearModalOpen(false);
          setEditingYear(null);
        }}
        onSaved={({ years: updatedYears, posts: updatedPosts }) => {
          setYears(updatedYears);
          if (updatedPosts) {
            setPosts(updatedPosts);
          }
        }}
      />

      <DeleteYearModal
        year={deletingYearTarget}
        postsCount={
          deletingYearTarget !== null
            ? (postsByYear.get(deletingYearTarget)?.length ?? 0)
            : 0
        }
        otherYears={sortedYears.filter((y) => y !== deletingYearTarget)}
        onClose={() => setDeletingYearTarget(null)}
        onDeleted={({ years: updatedYears, posts: updatedPosts }) => {
          setYears(updatedYears);
          setPosts(updatedPosts);
        }}
      />

      <RichEditorModal
        open={editorOpen}
        years={sortedYears}
        defaultYear={editorDefaultYear}
        editingPost={editingPost}
        onClose={() => setEditorOpen(false)}
        onSaved={handlePostSaved}
      />
    </div>
  );
}
