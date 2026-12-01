"use client";

import { useState, useEffect, useRef } from "react";
import { Lock, X } from "lucide-react";

interface UnlockModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: () => void;
}

export function UnlockModal({ open, onClose, onUnlocked }: UnlockModalProps) {
  const [passphrase, setPassphrase] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setPassphrase("");
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!passphrase.trim()) {
      setError("Passphrase is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passphrase }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Invalid passphrase.");
        setLoading(false);
        return;
      }

      onUnlocked();
      onClose();
    } catch {
      setError("Unable to verify passphrase.");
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
      aria-labelledby="unlock-modal-title"
    >
      <div
        className="w-full max-w-sm bg-[var(--canvas)] border border-[var(--hairline)]"
        style={{ borderRadius: "var(--r-md)", padding: "var(--sp-xl)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-[var(--sp-lg)]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--mute)]" />
            <h2
              id="unlock-modal-title"
              className="text-[var(--ink)] text-[16px] font-medium leading-[24px]"
            >
              Owner Unlock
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
              htmlFor="owner-passphrase"
              className="block text-[var(--body)] text-[12px] leading-[16px] mb-1.5 font-mono-code"
            >
              Secret Passphrase
            </label>
            <input
              ref={inputRef}
              id="owner-passphrase"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Enter owner passphrase"
              required
              className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] focus:border-[var(--mute)] outline-none text-[14px] leading-[20px]"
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
              {loading ? "Verifying..." : "Unlock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
