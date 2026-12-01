"use client";

import { useState, useEffect, useRef } from "react";
import { List, X } from "lucide-react";
import type { TocItem } from "@/lib/format";

interface ArticleReaderProps {
  htmlWithIds: string;
  toc: TocItem[];
}

export function ArticleReader({ htmlWithIds, toc }: ArticleReaderProps) {
  const [progress, setProgress] = useState(0);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [lightboxAlt, setLightboxAlt] = useState<string>("");
  const proseRef = useRef<HTMLDivElement>(null);

  // Reading progress bar
  useEffect(() => {
    function handleScroll() {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Inject Copy buttons into <pre> code blocks & image click lightbox handlers
  useEffect(() => {
    const container = proseRef.current;
    if (!container) return;

    // Code block copy buttons
    const preBlocks = Array.from(container.querySelectorAll("pre"));
    preBlocks.forEach((pre) => {
      if (pre.parentElement?.classList.contains("code-block-wrapper")) return;
      const wrapper = document.createElement("div");
      wrapper.className = "code-block-wrapper";
      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Copy";
      btn.className =
        "font-mono-code text-[11px] text-[var(--body)] hover:text-[var(--ink)] bg-[var(--canvas)] border border-[var(--hairline)] px-2 py-0.5 rounded-[var(--r-xs)] cursor-pointer transition-colors";
      btn.style.cssText = "position: absolute; top: 8px; right: 10px; z-index: 2;";
      btn.onclick = async () => {
        const text = pre.textContent ?? "";
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = "Copy";
          }, 1800);
        } catch {
          // Ignore clipboard errors
        }
      };
      wrapper.appendChild(btn);
    });

    // Image lightbox click
    function onContainerClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName.toLowerCase() === "img") {
        const img = target as HTMLImageElement;
        setLightboxSrc(img.src);
        setLightboxAlt(img.getAttribute("data-caption") || img.alt || "");
      }
    }
    container.addEventListener("click", onContainerClick);
    return () => container.removeEventListener("click", onContainerClick);
  }, [htmlWithIds]);

  useEffect(() => {
    if (!lightboxSrc) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxSrc(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxSrc]);

  return (
    <>
      {/* Top Reading Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[var(--primary)] transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Mobile Collapsible TOC */}
      {toc.length > 0 && (
        <details className="lg:hidden mb-8 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[var(--r-md)] p-4">
          <summary className="font-mono-code text-[12px] text-[var(--ink)] uppercase tracking-wide cursor-pointer inline-flex items-center gap-2">
            <List className="w-3.5 h-3.5 text-[var(--mute)]" />
            <span>Table of Contents ({toc.length})</span>
          </summary>
          <ul className="mt-3 space-y-1.5 border-t border-[var(--hairline)] pt-3">
            {toc.map((item) => (
              <li
                key={item.id}
                style={{ paddingLeft: `${(item.level - 1) * 12}px` }}
              >
                <a
                  href={`#${item.id}`}
                  className="text-[13px] text-[var(--body)] hover:text-[var(--ink)] no-underline block py-0.5"
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div
          ref={proseRef}
          className={`blog-prose min-w-0 ${
            toc.length > 0 ? "lg:col-span-9" : "lg:col-span-12"
          }`}
          dangerouslySetInnerHTML={{ __html: htmlWithIds }}
        />

        {toc.length > 0 && (
          <aside className="hidden lg:block lg:col-span-3 sticky top-20 border-l border-[var(--hairline)] pl-4">
            <p className="font-mono-code text-[11px] uppercase tracking-wide text-[var(--mute)] mb-3">
              On this page
            </p>
            <ul className="space-y-1.5">
              {toc.map((item) => (
                <li
                  key={item.id}
                  style={{ paddingLeft: `${(item.level - 1) * 10}px` }}
                >
                  <a
                    href={`#${item.id}`}
                    className="text-[13px] leading-[18px] text-[var(--body)] hover:text-[var(--ink)] no-underline block py-0.5 transition-colors"
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {/* Image Zoom Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-xs p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Image zoom preview"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            className="absolute top-4 right-4 text-[var(--ink)] bg-[var(--canvas-soft)] border border-[var(--hairline)] p-2 rounded-[var(--r-full)] cursor-pointer"
            aria-label="Close image preview"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxSrc}
            alt={lightboxAlt}
            className="max-w-full max-h-[84vh] object-contain border border-[var(--hairline)] rounded-[var(--r-md)]"
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxAlt && (
            <p className="font-mono-code text-[12px] text-[var(--body)] mt-3 text-center max-w-xl">
              {lightboxAlt}
            </p>
          )}
        </div>
      )}
    </>
  );
}
