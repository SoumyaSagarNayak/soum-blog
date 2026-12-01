# User Guide — Soum Blogs

Welcome to **Soum Blogs**, a minimal personal technical blog where you write, format, and publish directly inside a Word-style browser editor.

---

## 1. 3-Step Quick Setup

1. **Copy environment variables:**
   ```bash
   cp .env.example .env.local
   ```
2. **Configure `.env.local` (gitignored & private):**
   - `OWNER_PASSPHRASE` — Set your secret passphrase.
   - `GITHUB_TOKEN` & `GITHUB_DATA_REPO` — For zero-quota production storage & jsDelivr image CDN. *(Optional locally: falls back to `.data/blogs.json` on disk + compressed inline WebP images.)*
3. **Run the app:**
   ```bash
   pnpm dev
   ```

---

## 2. Browsing & Year Folders

- **Homepage (`/`):** Shows each year folder (`2026`, `2027`, etc.) with its **5 most recent posts** in a compact horizontal row.
- **Full Year Archive (`/year/[year]`):** Click any year folder header or **`View all →`** to open the dedicated year page with instant search, `#Tag` filtering, and a clean vertical list of all posts in that year.

---

## 3. Unlocking Owner Mode (No `/admin` Page)

By default, visitors see a pure, read-only blog.

- **Keyboard Shortcut:** Press `Ctrl + Shift + U` (or `Cmd + Shift + U` on macOS).
- **Footer Icon:** Click the subtle lock icon in the bottom-right corner of the footer.
- Enter your `OWNER_PASSPHRASE` and click **Unlock**.

Once unlocked, inline controls appear:
- **`+ Add Year`** — Create a new year folder (e.g., `2027`).
- **Rename / Delete Year** — Rename a year (auto-updates all posts) or delete a year (choose to move its posts to another year or delete them).
- **`+ Write Blog`** — Open the Word-style rich editor.
- **`Edit` / `Delete`** — Appears on every post card and list row.
- Click the **Owner** pill in the top bar (or press `Ctrl + Shift + U` again) to lock your session when done.

---

## 4. Writing & Formatting a Blog

Click **`+ Write Blog`** to open the Word-style editor:

- **Metadata Bar:** Set Title, Year Folder (or click `+ New`), Publication Date (rendered as `30th November 2026`), `#Hashtags`, optional Cover Image, and Summary.
- **Formatting Toolbar, Bubble Menu & `/` Slash Commands:**
  - Normal text, `H1`–`H3`, Bold, Italic, Underline, Strikethrough, Inline Code, Text Color, Highlight Marker, Alignment (Left/Center/Right/Justify).
  - Bullet Lists, Numbered Lists, Checklists, Blockquotes, Callout Boxes (`Tip`/`Note`/`Warning`), Syntax-Highlighted Code Blocks (with language selector), Tables (`3×3` + add row/col), Dividers, and Hyperlinks.
  - **Images:** Drag-and-drop, paste (`Ctrl+V`), or click the Image icon to upload from your computer drive (auto-compressed to WebP). Click any inserted image to resize (`25%–100%`), align (`Left`/`Center`/`Right`), or add a caption.
- **Drafts & Preview:** Your work auto-saves to `localStorage`; toggle **Write / Preview** in the header anytime before clicking **Publish Blog**.

---

## 5. Reading, Liking, Exporting & Sharing

On any `/blog/[slug]` page:
- **Reading Aids:** Top reading progress bar, auto-generated Table of Contents, code block Copy buttons, and click-to-zoom image lightbox.
- **Like:** Click the heart button to like/unlike an article.
- **Export:** Click **Download as PDF** or **Download as Word (.docx)**.
- **Share Modal:** Click **Share** to preview the live social link card, copy the exact article URL with toast feedback, or share directly to **LinkedIn**, **WhatsApp**, **X**, or your device's native share sheet.
