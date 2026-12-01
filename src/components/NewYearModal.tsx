"use client";

import { useState, useEffect, useRef } from "react";
import { FolderPen, FolderPlus, X } from "lucide-react";
import type { BlogPost } from "@/types/blog";

interface NewYearModalProps {
  open: boolean;
  existingYears: number[];
  editingYear?: number | null;
  onClose: () => void;
  onSaved: (result: {
    years: number[];
    posts?: BlogPost[];
    renamedFrom?: number;
    renamedTo?: number;
  }) => void;
}

export function NewYearModal({
  open,
  existingYears,
  editingYear = null,
  onClose,
  onSaved,
}: NewYearModalProps) {
  const isEditing = editingYear !== null;
  const suggested = isEditing
    ? editingYear
    : existingYears.length > 0
    ? Math.max(...existingYears) + 1
    : new Date().getFullYear();

  const [yearInput, setYearInput] = useState(String(suggested));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setYearInput(String(suggested));
      const timer = setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [open, suggested]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedYear = Number.parseInt(yearInput, 10);
    if (Number.isNaN(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      setError("Enter a valid year between 2000 and 2100.");
      return;
    }

    if (isEditing && parsedYear === editingYear) {
      onClose();
      return;
    }

    if (!isEditing && existingYears.includes(parsedYear)) {
      setError(`Folder ${parsedYear} already exists.`);
      return;
    }

    setLoading(true);
    try {
      const res = isEditing
        ? await fetch(`/api/years/${editingYear}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ newYear: parsedYear }),
          })
        : await fetch("/api/years", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ year: parsedYear }),
          });

      const data = (await res.json().catch(() => ({}))) as {
        years?: number[];
        posts?: BlogPost[];
        error?: string;
      };

      if (!res.ok || !data.years) {
        setError(data.error || "Failed to save year folder.");
        setLoading(false);
        return;
      }

      onSaved({
        years: data.years,
        posts: data.posts,
        renamedFrom: isEditing ? editingYear! : undefined,
        renamedTo: isEditing ? parsedYear : undefined,
      });
      onClose();
    } catch {
      setError("Unexpected error saving year folder.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-year-title"
    >
      <div
        className="w-full max-w-sm bg-[var(--canvas)] border border-[var(--hairline)]"
        style={{ borderRadius: "var(--r-md)", padding: "var(--sp-xl)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-[var(--sp-lg)]">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <FolderPen className="w-4 h-4 text-[var(--mute)]" />
            ) : (
              <FolderPlus className="w-4 h-4 text-[var(--mute)]" />
            )}
            <h2
              id="new-year-title"
              className="text-[var(--ink)] text-[16px] font-medium leading-[24px]"
            >
              {isEditing ? `Rename ${editingYear} Folder` : "New Year Folder"}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="year-number"
              className="block text-[var(--body)] text-[12px] leading-[16px] mb-1.5 font-mono-code"
            >
              {isEditing ? "New Year (moves all posts in folder)" : "Year"}
            </label>
            <input
              ref={inputRef}
              id="year-number"
              type="number"
              min={2000}
              max={2100}
              value={yearInput}
              onChange={(e) => setYearInput(e.target.value)}
              required
              className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] focus:border-[var(--mute)] outline-none text-[14px] leading-[20px] font-mono-code"
              style={{
                padding: "var(--sp-sm) var(--sp-md)",
                borderRadius: "var(--r-sm)",
              }}
            />
          </div>

          {error && (
            <p className="text-[13px] leading-[18px] text-[#e07a7a] font-mono-code">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-[var(--sp-sm)] pt-2">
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
              type="submit"
              disabled={loading}
              className="bg-[var(--primary)] text-[var(--on-primary)] text-[14px] font-medium leading-[20px] cursor-pointer hover:opacity-90 disabled:opacity-50 transition-opacity"
              style={{
                padding: "var(--sp-sm) var(--sp-lg)",
                borderRadius: "var(--r-sm)",
              }}
            >
              {loading
                ? "Saving..."
                : isEditing
                ? "Save Year"
                : "Create Folder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
