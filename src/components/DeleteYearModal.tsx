"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import type { BlogPost } from "@/types/blog";

interface DeleteYearModalProps {
  year: number | null;
  postsCount: number;
  otherYears: number[];
  onClose: () => void;
  onDeleted: (result: { years: number[]; posts: BlogPost[] }) => void;
}

export function DeleteYearModal({
  year,
  postsCount,
  otherYears,
  onClose,
  onDeleted,
}: DeleteYearModalProps) {
  const [mode, setMode] = useState<"move" | "delete">(
    otherYears.length > 0 ? "move" : "delete"
  );
  const [targetYear, setTargetYear] = useState<number>(otherYears[0] ?? 2026);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (year !== null) {
      setError(null);
      setMode(otherYears.length > 0 && postsCount > 0 ? "move" : "delete");
      if (otherYears.length > 0) {
        setTargetYear(otherYears[0]);
      }
    }
  }, [year, otherYears, postsCount]);

  if (year === null) return null;

  async function handleConfirm() {
    if (year === null) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/years/${year}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          postsCount > 0 && mode === "move" ? { moveToYear: targetYear } : {}
        ),
      });

      const data = (await res.json().catch(() => ({}))) as {
        years?: number[];
        posts?: BlogPost[];
        error?: string;
      };

      if (!res.ok || !data.years || !data.posts) {
        setError(data.error || "Failed to delete year folder.");
        setLoading(false);
        return;
      }

      onDeleted({ years: data.years, posts: data.posts });
      onClose();
    } catch {
      setError("Unexpected error deleting year folder.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-year-title"
    >
      <div
        className="w-full max-w-md bg-[var(--canvas)] border border-[var(--hairline)]"
        style={{ borderRadius: "var(--r-md)", padding: "var(--sp-xl)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-[var(--sp-lg)]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#e07a7a]" />
            <h2
              id="delete-year-title"
              className="text-[var(--ink)] text-[16px] font-medium leading-[24px]"
            >
              Delete {year} Folder
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer p-1"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {postsCount === 0 ? (
          <p className="text-[var(--body)] text-[14px] leading-[20px] mb-5">
            This folder is empty. Are you sure you want to remove{" "}
            <span className="text-[var(--ink)] font-mono-code">{year}</span>?
          </p>
        ) : (
          <div className="space-y-3 mb-5">
            <p className="text-[var(--body)] text-[14px] leading-[20px]">
              The <span className="text-[var(--ink)] font-mono-code">{year}</span>{" "}
              folder contains{" "}
              <span className="text-[var(--ink)] font-medium">
                {postsCount} {postsCount === 1 ? "post" : "posts"}
              </span>
              . Choose what to do with them:
            </p>

            {otherYears.length > 0 && (
              <label
                className={`flex items-start gap-2.5 border cursor-pointer transition-colors ${
                  mode === "move"
                    ? "border-[var(--mute)] bg-[var(--canvas-soft)]"
                    : "border-[var(--hairline)] bg-[var(--canvas)]"
                }`}
                style={{ padding: "var(--sp-md)", borderRadius: "var(--r-sm)" }}
              >
                <input
                  type="radio"
                  name="delete-year-mode"
                  checked={mode === "move"}
                  onChange={() => setMode("move")}
                  className="mt-1"
                />
                <div className="flex-1 space-y-2">
                  <span className="block text-[14px] text-[var(--ink)] font-medium">
                    Move posts to another year
                  </span>
                  {mode === "move" && (
                    <select
                      value={targetYear}
                      onChange={(e) => setTargetYear(Number(e.target.value))}
                      className="w-full bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline)] outline-none font-mono-code text-[13px]"
                      style={{
                        padding: "var(--sp-xs) var(--sp-sm)",
                        borderRadius: "var(--r-sm)",
                      }}
                    >
                      {otherYears.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </label>
            )}

            <label
              className={`flex items-start gap-2.5 border cursor-pointer transition-colors ${
                mode === "delete"
                  ? "border-[#e07a7a] bg-[var(--canvas-soft)]"
                  : "border-[var(--hairline)] bg-[var(--canvas)]"
              }`}
              style={{ padding: "var(--sp-md)", borderRadius: "var(--r-sm)" }}
            >
              <input
                type="radio"
                name="delete-year-mode"
                checked={mode === "delete"}
                onChange={() => setMode("delete")}
                className="mt-1"
              />
              <div>
                <span className="block text-[14px] text-[#e07a7a] font-medium">
                  Delete folder and all {postsCount} posts
                </span>
                <span className="block text-[12px] text-[var(--mute)]">
                  This action cannot be undone.
                </span>
              </div>
            </label>
          </div>
        )}

        {error && (
          <p className="text-[13px] text-[#e07a7a] font-mono-code mb-3">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-[var(--sp-sm)]">
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--body)] hover:text-[var(--ink)] text-[14px] font-medium leading-[20px] cursor-pointer transition-colors"
            style={{
              padding: "var(--sp-sm) var(--sp-lg)",
              borderRadius: "var(--r-sm)",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className={`text-[14px] font-medium leading-[20px] cursor-pointer transition-opacity disabled:opacity-50 ${
              mode === "delete" && postsCount > 0
                ? "bg-[#c85a5a] text-[#f7f5f0] hover:opacity-90"
                : "bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-90"
            }`}
            style={{
              padding: "var(--sp-sm) var(--sp-lg)",
              borderRadius: "var(--r-sm)",
            }}
          >
            {loading
              ? "Processing..."
              : postsCount > 0 && mode === "move"
              ? `Move & Delete ${year}`
              : `Delete ${year}`}
          </button>
        </div>
      </div>
    </div>
  );
}
