export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

/**
 * Formats YYYY-MM-DD as "30th November 2026"
 */
export function formatOrdinalDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    const fallback = new Date(dateStr);
    if (Number.isNaN(fallback.getTime())) return dateStr;
    const d = fallback.getDate();
    const month = fallback.toLocaleDateString("en-US", { month: "long" });
    return `${d}${getOrdinalSuffix(d)} ${month} ${fallback.getFullYear()}`;
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));
  const month = date.toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  });

  return `${day}${getOrdinalSuffix(day)} ${month} ${year}`;
}

/**
 * Formats YYYY-MM-DD as "30th Nov 2026" for compact cards
 */
export function formatShortDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    const fallback = new Date(dateStr);
    if (Number.isNaN(fallback.getTime())) return dateStr;
    const d = fallback.getDate();
    const month = fallback.toLocaleDateString("en-US", { month: "short" });
    return `${d}${getOrdinalSuffix(d)} ${month} ${fallback.getFullYear()}`;
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));
  const month = date.toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });

  return `${day}${getOrdinalSuffix(day)} ${month} ${year}`;
}

export function normalizeTag(raw: string): string {
  return raw.trim().replace(/^#+/, "").replace(/\s+/g, "");
}

export function extractFirstImageFromHtml(html: string): string | null {
  const match = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
  return match ? match[1] : null;
}

export function extractPlainTextExcerpt(html: string, maxLength = 160): string {
  const stripped = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (stripped.length <= maxLength) return stripped;
  return `${stripped.slice(0, maxLength - 1).trimEnd()}…`;
}

export function countWordsFromHtml(html: string): number {
  const plain = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return 0;
  return plain.split(" ").filter(Boolean).length;
}

export function calculateReadTime(html: string): string {
  const words = countWordsFromHtml(html);
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export interface TocItem {
  id: string;
  text: string;
  level: 1 | 2 | 3;
}

export function extractTocAndInjectIds(html: string): {
  htmlWithIds: string;
  toc: TocItem[];
} {
  const toc: TocItem[] = [];
  const usedIds = new Map<string, number>();

  const htmlWithIds = html.replace(
    /<h([1-3])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_match, levelStr: string, attrs: string, inner: string) => {
      const level = Number(levelStr) as 1 | 2 | 3;
      const text = inner.replace(/<[^>]+>/g, "").trim();
      const baseId = slugifyTitle(text) || `section-${toc.length + 1}`;
      const count = usedIds.get(baseId) ?? 0;
      usedIds.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

      if (text) {
        toc.push({ id, text, level });
      }

      const cleanedAttrs = attrs.replace(/\s+id=["'][^"']*["']/gi, "");
      return `<h${level}${cleanedAttrs} id="${id}">${inner}</h${level}>`;
    }
  );

  return { htmlWithIds, toc };
}
