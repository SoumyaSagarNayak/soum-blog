# Architecture — Soum Blogs

## 1. High-Level Overview

**Soum Blogs** is a modular Next.js (App Router, TypeScript, Tailwind CSS) personal technical blog engineered for zero-maintenance browser-based publishing. There is no separate `/admin` route and no multi-user auth database.

```
Visitor / Owner Browser
   ├── GET /                        ──▶ Compact Homepage (5 most recent posts per year)
   ├── GET /year/[year]             ──▶ Dedicated Year Archive (Search, #Tags, full vertical list)
   ├── GET /blog/[slug]             ──▶ Reader View (Progress bar, TOC, Lightbox, Exports, OG)
   ├── GET /blog/[slug]/opengraph-image ──▶ Dynamic 1200×630 next/og social card
   │
   ├── POST /api/auth/unlock        ──▶ Verifies OWNER_PASSPHRASE (crypto.timingSafeEqual)
   │                                    Issues HttpOnly HMAC-SHA256 cookie
   ├── POST /api/auth/lock          ──▶ Clears owner session cookie
   ├── POST /api/years              ──▶ Owner-verified: creates year folder
   ├── PATCH / DELETE /api/years/[year] ──▶ Owner-verified: renames or deletes/moves year
   ├── POST /api/posts              ──▶ Owner-verified: creates or updates post
   ├── DELETE /api/posts/[id]       ──▶ Owner-verified: deletes post
   ├── POST /api/posts/[id]/like    ──▶ Public: increments/decrements post like counter
   └── POST /api/upload             ──▶ Owner-verified: signs & uploads image to Cloudinary
```

---

## 2. Design System (`design.md`)

All UI surfaces strictly follow [design.md](./design.md):
- **Palette:** Warm near-charcoal canvas (`#2b2622`), soft card surface (`#383330`), hairline dividers (`#3f3a36`), off-white primary/ink (`#f7f5f0`), and warm neutral text hierarchy (`#dad2c1`, `#c9c0ad`, `#aea69c`).
- **Typography:** `Inter` (400/500) for UI and narrative, `DM Mono` (400) for dates, hashtags, and code, and `Instrument Serif` (italic) for editorial accents.
- **Depth & Geometry:** Surface contrast + `1px solid var(--hairline)` borders (no drop-shadows) with tight `3px` (`--r-sm`) button/chip radii and `4px` (`--r-md`) card radii.

---

## 3. Security Model (Owner-Only Inline Unlock)

1. **Zero Hardcoded Secrets (`src/lib/auth.ts`):**
   - `OWNER_PASSPHRASE` is read strictly from server environment variables (`process.env.OWNER_PASSPHRASE`), never hardcoded in source code and never exposed to client bundles.
   - `.env.local` and `.data/` are gitignored so personal passphrases, API secrets, and local draft data never reach GitHub.
2. **Passphrase Verification & Session Cookie:**
   - `POST /api/auth/unlock` compares the submitted passphrase against `OWNER_PASSPHRASE` using constant-time `crypto.timingSafeEqual`.
   - On success, the server sets an `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookie (`soum_owner_session`) containing a 7-day expiration timestamp and an HMAC-SHA256 signature.
3. **Server-Side Route Protection:**
   - Every mutating owner route (`/api/years`, `/api/years/[year]`, `/api/posts`, `/api/posts/[id]`, `/api/upload`) verifies `isOwnerAuthenticated()` before touching storage or Cloudinary.
   - Public visitors never receive write controls in the DOM unless `isOwnerAuthenticated()` returns `true`.

---

## 4. Data & Media Persistence

- **Primary Store (`src/lib/githubStore.ts` + `src/lib/store.ts`):** Uses a dedicated **GitHub Data Repo** (`GITHUB_TOKEN` + `GITHUB_DATA_REPO` + `GITHUB_DATA_BRANCH`) via the GitHub Contents API, storing `data/years.json` and `data/posts.json` with automatic `409 Conflict` SHA retry.
- **Optional Upstash Redis:** If `GITHUB_*` is not set and `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` are provided, `store.ts` uses Upstash Redis.
- **Local Fallback:** When neither is set, `store.ts` automatically reads/writes `.data/blogs.json` on disk (gitignored) so local development works out of the box.
- **Image Pipeline (`src/lib/imageCompress.ts` + `/api/upload`):**
  1. Client-side `<canvas>` resizes images to max `1400px` width and compresses to WebP (`0.82` quality).
  2. Server `/api/upload` commits the compressed image into `images/` in `GITHUB_DATA_REPO` and returns a `https://cdn.jsdelivr.net/gh/...` CDN URL (with optional Cloudinary or inline WebP fallback).

---

## 5. Reader Experience, Exports & Link Previews

- **Reader Enhancements (`src/components/ArticleReader.tsx`):** Reading progress bar, auto-generated Table of Contents from `H1`–`H3` headings (`extractTocAndInjectIds`), per-code-block Copy buttons, and click-to-zoom image lightbox.
- **PDF Export (`src/lib/exportPost.ts`):** Uses `html2pdf.js` on a self-contained, explicitly hex-styled print DOM container with `page-break-after: avoid` on headings and `page-break-inside: avoid` on code blocks, callouts, and images.
- **Word Export (`src/lib/exportPost.ts`):** Uses `docx` (`Document`, `Packer`, `Paragraph`, `TextRun`, `ImageRun`) to walk the HTML DOM and produce a native editable `.docx` file.
- **Share Modal & Toast (`src/components/BlogActionsBar.tsx`):** Clicking **Share** opens a modal with a live social card preview, one-click Copy Link for the exact `/blog/[slug]` URL with toast feedback, direct LinkedIn / WhatsApp / X share links, and native mobile `navigator.share` support.
- **Open Graph Play Cards (`src/app/blog/[slug]/page.tsx` & `opengraph-image.tsx`):** `generateMetadata` injects `og:title`, `og:description`, `og:url`, `og:type="article"`, `og:image` (using the post's cover image or dynamic `1200×630` `ImageResponse` card), and Twitter `summary_large_image` tags.
