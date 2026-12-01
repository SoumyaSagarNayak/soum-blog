"use client";

import Link from "next/link";
import { LockOpen } from "lucide-react";

interface NavbarProps {
  isOwner?: boolean;
  onLock?: () => void;
}

export function Navbar({ isOwner = false, onLock }: NavbarProps) {
  return (
    <header
      className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-[var(--canvas)]/95 backdrop-blur-md px-4 py-2.5 sm:px-6"
    >
      <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-[var(--ink)] text-[14px] font-medium leading-[20px] tracking-tight no-underline hover:opacity-80 transition-opacity inline-flex items-center gap-2"
        >
          <span>Soum</span>
          <span className="text-[var(--mute)]">/</span>
          <span className="font-editorial italic text-[18px] leading-none font-normal">
            Blogs
          </span>
        </Link>

        <nav className="flex items-center gap-[var(--sp-sm)]">
          <Link
            href="/"
            className="text-[var(--body)] hover:text-[var(--ink)] text-[14px] font-medium leading-[20px] no-underline transition-colors"
            style={{ padding: "var(--sp-xs) var(--sp-md)", borderRadius: "var(--r-sm)" }}
          >
            Archive
          </Link>
          <a
            href="https://soum-portfolio.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--body)] hover:text-[var(--ink)] text-[14px] font-medium leading-[20px] no-underline transition-colors"
            style={{ padding: "var(--sp-xs) var(--sp-md)", borderRadius: "var(--r-sm)" }}
          >
            Portfolio
          </a>
          {isOwner && onLock && (
            <button
              type="button"
              onClick={onLock}
              className="inline-flex items-center gap-1.5 text-[var(--on-primary)] bg-[var(--primary)] text-[13px] font-medium leading-[18px] cursor-pointer hover:opacity-90 transition-opacity"
              style={{
                padding: "var(--sp-xs) var(--sp-md)",
                borderRadius: "var(--r-sm)",
              }}
              title="Lock owner mode"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>Owner</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
