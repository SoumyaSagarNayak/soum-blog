# Soum Blogs

A classic, minimal, fast personal technical blog where articles are written, formatted, and published directly inside a Word-document-style browser editor—with zero complex backend overhead.

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **TipTap**, and a **GitHub Data Repo** (for zero-quota JSON persistence + jsDelivr image CDN), strictly following [design.md](./design.md).

---

## Key Features

- **Compact Homepage (`/`) & Dedicated Year Folders (`/year/[year]`):**
  - Homepage shows each year (`2026`, `2027`, newest first) as a clickable folder header with only the **5 most recent posts** in a clean horizontal row (5-column grid on desktop, swipeable row on mobile).
  - Clicking any year folder or `View all →` navigates smoothly to `/year/[year]` with search, `#Tag` filtering, and a clean vertical list of all posts in that year.
- **Hidden Owner Mode (No `/admin` Dashboard):**
  - Visitors see a pure, read-only blog by default.
  - Press `Ctrl + Shift + U` (or click the subtle footer lock icon) to unlock inline **`+ Add Year`**, **Rename / Delete Year** (with move-or-delete confirmation), **`+ Write Blog`**, and per-post **Edit / Delete** controls.
  - Secured server-side via `OWNER_PASSPHRASE` (`crypto.timingSafeEqual`) + `HttpOnly` HMAC-SHA256 cookie.
- **MS Word-Style Rich Document Editor:**
  - Powered by TipTap with a sticky formatting toolbar, `/` Slash Commands, and Selection Bubble Menu.
  - Supports Headings (`H1`–`H3`), Bold/Italic/Underline/Strikethrough/Inline Code, Text Color, Highlight Marker, Alignment, Bullet/Numbered/Checklist lists, Blockquotes, Callout Boxes (`Tip`/`Note`/`Warning`), Syntax-Highlighted Code Blocks (with language selector), Tables, Dividers, Hyperlinks, Cover Image upload, and drag-and-drop / paste (`Ctrl+V`) / file-picker image uploads (auto-compressed to WebP client-side).
  - Includes Undo/Redo, `localStorage` auto-save drafts, live Word Count & Read Time, and a **Write / Preview** toggle.
- **Reader Experience, Exports & Rich Link Previews:**
  - Top reading progress bar, auto-generated Table of Contents, code block Copy buttons, image zoom lightbox, and persistent **Like** counter.
  - One-click client-side **Download as PDF** (`html2pdf.js`) and **Download as Word (.docx)** (`docx`).
  - **Share Modal** with live social card preview, one-click Copy Link + toast, LinkedIn / WhatsApp / X share links, native mobile `navigator.share`, and dynamic `generateMetadata` + `next/og` (`ImageResponse`) play cards.

---

## Quick 3-Step Local Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Create `.env.local`:**
   ```bash
   cp .env.example .env.local
   ```
   Set `OWNER_PASSPHRASE` in `.env.local` (leave `UPSTASH_*` and `CLOUDINARY_*` blank for automatic local `.data/blogs.json` + inline WebP fallback).
3. **Run the development server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Deploying Live (Vercel + Zero-Quota GitHub Data Repo)

1. **Create a separate public GitHub repo** (e.g. `soum-blogs-data`) initialized with a README.
   - Generate a **Fine-Grained Personal Access Token** on GitHub (`Settings → Developer settings → Personal access tokens → Fine-grained tokens`) with **Contents: Read and write** permission scoped **only** to `soum-blogs-data`.
   - *(Why a separate public repo? Publishing posts/images commits to `soum-blogs-data` without triggering Vercel rebuilds, and images are served free & unlimited via `cdn.jsdelivr.net`.)*
2. **Push this app repo (`soum-blogs`) to GitHub** (`.env.local` and `.data/` are gitignored).
3. **Import `soum-blogs` into [Vercel](https://vercel.com)**, add these Environment Variables, and click **Deploy**:
   - `OWNER_PASSPHRASE` = *(your secret passphrase)*
   - `GITHUB_TOKEN` = *(your fine-grained PAT)*
   - `GITHUB_DATA_REPO` = `<your-username>/soum-blogs-data`
   - `GITHUB_DATA_BRANCH` = `main`
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-project>.vercel.app`

---

## Documentation

- [User Guide](./userguide.md) — How to unlock Owner Mode, write/format posts, manage years, and export.
- [Architecture](./architecture.md) — System architecture, security model, data persistence, and export pipeline.
- [Decisions](./desicion.md) — Engineering and UI/UX trade-offs.
- [Design System](./design.md) — Colors, typography, spacing, and component tokens.
