# Architectural & Design Decisions (`desicion.md`)

This document records the key engineering and UX decisions made for **Soum Blogs**.

---

## 1. Compact 5-Post Homepage + Dedicated `/year/[year]` Archive
- **Decision:** Limit the homepage (`/`) to showing the **5 most recent posts** per year in a horizontal row (5-column grid on desktop, swipeable row on mobile), and move full year browsing/filtering to `/year/[year]`.
- **Why:** Keeps the homepage airy and non-bulky even as the archive grows to dozens of posts per year, while giving each year a dedicated, distraction-free vertical list view with search and `#Tag` filtering.

## 2. No `/admin` Route — Inline Passphrase Unlock & Safe Year Management
- **Decision:** Keep the site 100% read-only for visitors by default, with a subtle footer lock icon and `Ctrl+Shift+U` shortcut that opens a minimal passphrase modal.
- **Why:** Eliminates admin dashboard boilerplate while letting the owner create, rename (auto-migrating linked posts), and safely delete year folders (choose to move posts to another year or delete them) inline.
- **Security:** `OWNER_PASSPHRASE` is never hardcoded in source code and never exposed to client bundles. Verification uses `crypto.timingSafeEqual` on the server and issues an `HttpOnly`, HMAC-SHA256 signed session cookie (`soum_owner_session`).

## 3. MS Word-Style TipTap Editor (Toolbar + Slash Commands + Bubble Menu)
- **Decision:** Build on TipTap (`StarterKit` + `CodeBlockLowlight` + `Underline` + `TextAlign` + `Color` + `Highlight` + `TaskList` + `Table` + custom `CalloutExtension` + `RichImageExtension`).
- **Why:** Delivers a familiar Word/Notion writing workflow with headings, callouts, checklists, tables, syntax-highlighted code blocks, image resizing/alignment/captions, `localStorage` draft auto-save, and a live Preview toggle—without requiring external markdown editors.

## 4. Separate GitHub Data Repo + Local JSON Fallback
- **Decision:** Persist `data/years.json`, `data/posts.json`, and uploaded `.webp` images in a separate **GitHub Data Repo** (`GITHUB_TOKEN` + `GITHUB_DATA_REPO`), with optional Upstash/Cloudinary support and an automatic `.data/blogs.json` local fallback.
- **Why:** 100% free with zero monthly credit or bandwidth quotas (images served via `cdn.jsdelivr.net`), full Git version history of every post and image, and zero unnecessary Vercel rebuilds since data lives in a separate repo.

## 5. Client-Side Image Compression + Server-Signed Cloudinary Upload
- **Decision:** Resize and compress images to WebP in the browser (`src/lib/imageCompress.ts`) before sending to `/api/upload`, which signs and uploads to Cloudinary (with an inline WebP data-URL fallback if Cloudinary is unconfigured).
- **Why:** Keeps payloads small and page loads fast, while ensuring only the authenticated owner can upload media to Cloudinary (API secret never leaves the server).

## 6. Client-Side PDF (`html2pdf.js`) & Word (`.docx`) Exports
- **Decision:** Generate both PDF and `.docx` files directly in the browser on `/blog/[slug]` using `html2pdf.js` and `docx`.
- **Why:** Avoids heavy server-side headless Chromium instances (Puppeteer/Playwright) on serverless functions. The PDF exporter renders into an isolated container with explicit hex colors so modern Tailwind CSS variables never break `html2canvas`.

## 7. Dynamic Open Graph Play Cards (`generateMetadata` + `next/og`)
- **Decision:** Inject `og:title`, `og:description`, `og:url`, `og:type="article"`, and `twitter:card="summary_large_image"` per post, using the post's cover image or an auto-generated `1200×630` `ImageResponse` card (`src/app/blog/[slug]/opengraph-image.tsx`).
- **Why:** Ensures every shared link on LinkedIn, WhatsApp, X, and Discord renders a crisp, branded preview card matching `design.md`—even for text-only posts without a cover image.
