import {
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { formatOrdinalDate } from "./format";
import type { BlogPost } from "@/types/blog";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Client-side PDF generation via html2pdf.js using explicit hex styles
 * and print page-break rules for a clean, publication-grade PDF.
 */
export async function exportPostAsPdf(post: BlogPost): Promise<void> {
  const html2pdfModule = await import("html2pdf.js");
  const html2pdf = html2pdfModule.default;

  const siteBase =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
          /\/$/,
          ""
        );
  const articleUrl = `${siteBase}/blog/${post.slug}`;

  const container = document.createElement("div");
  container.style.cssText =
    "font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1f1b18; background: #ffffff; padding: 12px 16px; max-width: 720px; margin: 0 auto; line-height: 1.65;";

  const tagsHtml =
    post.tags.length > 0
      ? `<div style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px;">${post.tags
          .map(
            (t) =>
              `<span style="font-family: 'Courier New', monospace; font-size: 11px; color: #4a433d; background: #f3efe8; border: 1px solid #dfd8cd; padding: 2px 7px; border-radius: 3px;">#${escapeHtml(
                t
              )}</span>`
          )
          .join("")}</div>`
      : "";

  container.innerHTML = `
    <header style="border-bottom: 1.5px solid #d6cfc7; padding-bottom: 18px; margin-bottom: 24px;">
      <div style="font-family: 'Courier New', monospace; font-size: 11px; color: #6b5f52; margin-bottom: 8px; letter-spacing: 0.3px;">
        ${escapeHtml(formatOrdinalDate(post.publishedDate))} &nbsp;·&nbsp; Soumya Sagar Nayak
      </div>
      <h1 style="font-size: 26px; font-weight: 600; color: #1f1b18; margin: 0 0 10px 0; line-height: 1.22; letter-spacing: -0.5px;">
        ${escapeHtml(post.title)}
      </h1>
      <p style="font-size: 14px; color: #4a433d; margin: 0; line-height: 1.5;">
        ${escapeHtml(post.summary)}
      </p>
      ${tagsHtml}
    </header>
    <main class="pdf-body" style="font-size: 13.5px; color: #2b2622; line-height: 1.7;">
      ${post.contentHtml}
    </main>
    <footer style="margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2dcd3; font-family: 'Courier New', monospace; font-size: 10px; color: #7a7066; word-break: break-all;">
      Source: ${escapeHtml(articleUrl)}
    </footer>
  `;

  container.querySelectorAll("h1, h2, h3").forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const size = tag === "h1" ? "20px" : tag === "h2" ? "17px" : "15px";
    (el as HTMLElement).style.cssText = `
      color: #1f1b18;
      font-size: ${size};
      font-weight: 600;
      line-height: 1.3;
      margin: 22px 0 8px 0;
      page-break-after: avoid;
      break-after: avoid;
    `;
  });

  container.querySelectorAll("p").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "margin: 0 0 10px 0; line-height: 1.7; color: #2b2622;";
  });

  container.querySelectorAll("ul").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "margin: 8px 0 12px 0; padding-left: 22px; list-style-type: disc;";
  });

  container.querySelectorAll("ol").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "margin: 8px 0 12px 0; padding-left: 22px; list-style-type: decimal;";
  });

  container.querySelectorAll("li").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "margin: 4px 0; line-height: 1.6; color: #2b2622;";
  });

  container.querySelectorAll("code").forEach((el) => {
    if (el.parentElement?.tagName.toLowerCase() !== "pre") {
      (el as HTMLElement).style.cssText =
        "font-family: 'Courier New', monospace; font-size: 12px; background: #f3efe8; border: 1px solid #dfd8cd; padding: 1px 4px; border-radius: 2px; color: #1f1b18;";
    }
  });

  container.querySelectorAll("pre").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "background: #f5f2ec; border: 1px solid #d6cfc7; padding: 12px 14px; border-radius: 4px; font-family: 'Courier New', monospace; font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; margin: 14px 0; page-break-inside: avoid; break-inside: avoid; color: #1f1b18;";
  });

  container.querySelectorAll("blockquote, .blog-callout").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "border-left: 3px solid #6b5f52; background: #faf8f4; padding: 8px 14px; color: #4a433d; margin: 14px 0; font-style: italic; page-break-inside: avoid; break-inside: avoid;";
  });

  container.querySelectorAll("table").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12px;";
  });

  container.querySelectorAll("th, td").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "border: 1px solid #d6cfc7; padding: 6px 10px; text-align: left; color: #2b2622;";
  });

  container.querySelectorAll("hr").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "border: 0; border-top: 1px solid #d6cfc7; margin: 18px 0;";
  });

  container.querySelectorAll("a").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "color: #2b2622; text-decoration: underline;";
  });

  container.querySelectorAll("img").forEach((el) => {
    (el as HTMLElement).style.cssText =
      "display: block; max-width: 100%; max-height: 210mm; height: auto; object-fit: contain; border-radius: 4px; border: 1px solid #d6cfc7; margin: 16px auto; page-break-inside: avoid; break-inside: avoid;";
  });

  await html2pdf()
    .set({
      margin: [15, 14, 15, 14],
      filename: `${post.slug}.pdf`,
      image: { type: "jpeg", quality: 0.94 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["avoid-all", "css", "legacy"] },
    })
    .from(container)
    .save();
}

function collectInlineRuns(
  node: Node,
  style: {
    bold?: boolean;
    italics?: boolean;
    underline?: boolean;
    strike?: boolean;
    code?: boolean;
  } = {}
): TextRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text) return [];
    return [
      new TextRun({
        text,
        bold: style.bold,
        italics: style.italics,
        underline: style.underline ? {} : undefined,
        strike: style.strike,
        font: style.code ? "Consolas" : "Calibri",
      }),
    ];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  const nextStyle = {
    bold: style.bold || tag === "strong" || tag === "b",
    italics: style.italics || tag === "em" || tag === "i",
    underline: style.underline || tag === "u",
    strike: style.strike || tag === "s" || tag === "del",
    code: style.code || tag === "code",
  };

  if (tag === "br") return [new TextRun({ break: 1 })];

  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...collectInlineRuns(child, nextStyle));
  });
  return runs;
}

async function fetchImageForDocx(src: string): Promise<{
  data: Uint8Array;
  width: number;
  height: number;
  type: "png" | "jpg" | "gif" | "bmp";
} | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const mime = blob.type.toLowerCase();
    const type: "png" | "jpg" | "gif" | "bmp" = mime.includes("png")
      ? "png"
      : mime.includes("gif")
      ? "gif"
      : "jpg";

    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 540;
        const scale = img.width > maxW ? maxW / img.width : 1;
        resolve({
          w: Math.max(100, Math.round(img.width * scale)),
          h: Math.max(60, Math.round(img.height * scale)),
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ w: 480, h: 300 });
      };
      img.src = url;
    });

    return {
      data: new Uint8Array(arrayBuffer),
      width: dims.w,
      height: dims.h,
      type,
    };
  } catch {
    return null;
  }
}

/**
 * Client-side Word (.docx) generation via docx package.
 */
export async function exportPostAsDocx(post: BlogPost): Promise<void> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(post.contentHtml, "text/html");

  const children: Paragraph[] = [
    new Paragraph({
      text: post.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${formatOrdinalDate(post.publishedDate)}${
            post.tags.length > 0
              ? `  ·  ${post.tags.map((t) => `#${t}`).join(" ")}`
              : ""
          }`,
          color: "666666",
          size: 20,
        }),
      ],
      spacing: { after: 160 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: post.summary,
          italics: true,
          color: "444444",
        }),
      ],
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 4,
          color: "CCCCCC",
        },
      },
      spacing: { after: 280 },
    }),
  ];

  async function processBlock(el: HTMLElement) {
    const tag = el.tagName.toLowerCase();

    if (tag === "h1") {
      children.push(
        new Paragraph({
          text: el.textContent?.trim() ?? "",
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        })
      );
      return;
    }
    if (tag === "h2") {
      children.push(
        new Paragraph({
          text: el.textContent?.trim() ?? "",
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
        })
      );
      return;
    }
    if (tag === "h3") {
      children.push(
        new Paragraph({
          text: el.textContent?.trim() ?? "",
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 160, after: 80 },
        })
      );
      return;
    }
    if (tag === "hr") {
      children.push(
        new Paragraph({
          text: "",
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" },
          },
          spacing: { before: 160, after: 160 },
        })
      );
      return;
    }
    if (tag === "blockquote" || el.classList.contains("blog-callout")) {
      children.push(
        new Paragraph({
          children: collectInlineRuns(el, { italics: tag === "blockquote" }),
          indent: { left: 480 },
          border: {
            left: { style: BorderStyle.SINGLE, size: 12, color: "888888" },
          },
          spacing: { before: 120, after: 120 },
        })
      );
      return;
    }
    if (tag === "pre") {
      const lines = (el.textContent ?? "").split("\n");
      for (const line of lines) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line || " ",
                font: "Consolas",
                size: 20,
              }),
            ],
            shading: { fill: "F4F1EA" },
            indent: { left: 240 },
            spacing: { after: 40 },
          })
        );
      }
      return;
    }
    if (tag === "ul" || tag === "ol") {
      const items = Array.from(el.children).filter(
        (c) => c.tagName.toLowerCase() === "li"
      );
      items.forEach((li, index) => {
        const prefix = tag === "ol" ? `${index + 1}. ` : "• ";
        children.push(
          new Paragraph({
            children: [new TextRun({ text: prefix }), ...collectInlineRuns(li)],
            indent: { left: 360 },
            spacing: { after: 80 },
          })
        );
      });
      return;
    }
    if (tag === "img") {
      const src = el.getAttribute("src");
      if (src) {
        const imgData = await fetchImageForDocx(src);
        if (imgData) {
          children.push(
            new Paragraph({
              children: [
                new ImageRun({
                  data: imgData.data,
                  transformation: {
                    width: imgData.width,
                    height: imgData.height,
                  },
                  type: imgData.type,
                }),
              ],
              spacing: { before: 160, after: 160 },
            })
          );
        }
      }
      return;
    }

    const nestedImgs = Array.from(el.querySelectorAll("img"));
    const runs = collectInlineRuns(el);
    if (runs.length > 0) {
      children.push(
        new Paragraph({
          children: runs,
          spacing: { after: 140 },
        })
      );
    }
    for (const imgEl of nestedImgs) {
      await processBlock(imgEl as HTMLElement);
    }
  }

  for (const node of Array.from(parsed.body.children)) {
    await processBlock(node as HTMLElement);
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${post.slug}.docx`);
}
