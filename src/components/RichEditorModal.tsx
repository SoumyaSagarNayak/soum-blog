"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useEditor, EditorContent, BubbleMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import LinkExtension from "@tiptap/extension-link";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import { common, createLowlight } from "lowlight";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code,
  Code2,
  Eye,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquareQuote,
  Minus,
  Palette,
  PenLine,
  Plus,
  Quote,
  Redo,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo,
  X,
} from "lucide-react";
import { compressImageFile } from "@/lib/imageCompress";
import {
  calculateReadTime,
  countWordsFromHtml,
  formatOrdinalDate,
  normalizeTag,
} from "@/lib/format";
import { CalloutExtension, RichImageExtension } from "@/lib/tiptapExtensions";
import type { BlogPost } from "@/types/blog";

const lowlight = createLowlight(common);

const CODE_LANGUAGES = [
  "typescript",
  "javascript",
  "python",
  "rust",
  "go",
  "sql",
  "bash",
  "json",
  "css",
  "html",
  "plaintext",
];

const TEXT_COLORS = [
  { label: "Default", value: "#f7f5f0" },
  { label: "Warm", value: "#dad2c1" },
  { label: "Amber", value: "#e2b887" },
  { label: "Sage", value: "#b7c99e" },
  { label: "Coral", value: "#d9a189" },
  { label: "Sky", value: "#9ec2d9" },
];

const HIGHLIGHT_COLORS = [
  { label: "Amber", value: "#5c4a2e" },
  { label: "Sage", value: "#3f4f38" },
  { label: "Rose", value: "#4f3838" },
];

interface SlashItem {
  id: string;
  label: string;
  hint: string;
  action: () => void;
}

interface RichEditorModalProps {
  open: boolean;
  years: number[];
  defaultYear: number;
  editingPost?: BlogPost | null;
  onClose: () => void;
  onSaved: (post: BlogPost) => void;
}

export function RichEditorModal({
  open,
  years,
  defaultYear,
  editingPost = null,
  onClose,
  onSaved,
}: RichEditorModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [localYears, setLocalYears] = useState<number[]>(years);
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [quickNewYearOpen, setQuickNewYearOpen] = useState(false);
  const [quickNewYearValue, setQuickNewYearValue] = useState(
    String(new Date().getFullYear() + 1)
  );

  const [title, setTitle] = useState("");
  const [publishedDate, setPublishedDate] = useState(today);
  const [tagsInput, setTagsInput] = useState("");
  const [summary, setSummary] = useState("");
  const [coverImage, setCoverImage] = useState<string | null>(null);

  const [previewMode, setPreviewMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);

  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);

  const [editorHtmlSnapshot, setEditorHtmlSnapshot] = useState("");
  const [, setSelectionTick] = useState(0);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const draftKey = editingPost
    ? `soum_editor_draft_${editingPost.id}`
    : "soum_editor_draft_new";

  useEffect(() => {
    setLocalYears(years);
  }, [years]);

  async function uploadAndCompressImage(file: File): Promise<string | null> {
    setUploadingImage(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      const formData = new FormData();
      formData.append("file", compressed);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (!res.ok || !data.url) {
        setError(data.error || "Image upload failed.");
        return null;
      }
      return data.url;
    } catch {
      setError("Failed to upload image.");
      return null;
    } finally {
      setUploadingImage(false);
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      CodeBlockLowlight.configure({ lowlight }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      CalloutExtension,
      RichImageExtension.configure({ inline: false, allowBase64: true }),
      Placeholder.configure({
        placeholder:
          "Start writing your article… Type '/' for slash commands, paste or drop images directly.",
      }),
    ],
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "blog-prose min-h-[300px] outline-none px-5 py-4",
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of Array.from(items)) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              void uploadAndCompressImage(file).then((url) => {
                if (url && editor) {
                  editor
                    .chain()
                    .focus()
                    .setImage({ src: url, alt: file.name })
                    .run();
                }
              });
              return true;
            }
          }
        }
        return false;
      },
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const imgFile = Array.from(files).find((f) =>
          f.type.startsWith("image/")
        );
        if (!imgFile) return false;
        event.preventDefault();
        void uploadAndCompressImage(imgFile).then((url) => {
          if (url && editor) {
            editor
              .chain()
              .focus()
              .setImage({ src: url, alt: imgFile.name })
              .run();
          }
        });
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      setEditorHtmlSnapshot(html);

      // Detect slash command at cursor
      const { from } = ed.state.selection;
      const textBefore = ed.state.doc.textBetween(
        Math.max(0, from - 24),
        from,
        "\n"
      );
      const slashMatch = /(?:^|\s)\/([a-z0-9]*)$/i.exec(textBefore);
      if (slashMatch) {
        setSlashOpen(true);
        setSlashQuery(slashMatch[1].toLowerCase());
        setSlashIndex(0);
      } else {
        setSlashOpen(false);
      }
    },
    onSelectionUpdate: () => {
      setSelectionTick((t) => t + 1);
    },
  });

  // Load initial post or auto-saved draft
  useEffect(() => {
    if (!open || !editor) return;
    setError(null);
    setPreviewMode(false);
    setSlashOpen(false);
    setHasRestoredDraft(false);

    try {
      const rawDraft = localStorage.getItem(draftKey);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft) as {
          title?: string;
          summary?: string;
          tagsInput?: string;
          publishedDate?: string;
          selectedYear?: number;
          coverImage?: string | null;
          contentHtml?: string;
        };
        if (draft.title || draft.contentHtml) {
          setTitle(draft.title ?? "");
          setSummary(draft.summary ?? "");
          setTagsInput(draft.tagsInput ?? "");
          setPublishedDate(draft.publishedDate ?? today);
          setSelectedYear(draft.selectedYear ?? defaultYear);
          setCoverImage(draft.coverImage ?? null);
          editor.commands.setContent(draft.contentHtml ?? "");
          setEditorHtmlSnapshot(draft.contentHtml ?? "");
          setHasRestoredDraft(true);
          return;
        }
      }
    } catch {
      // Ignore draft parse error
    }

    if (editingPost) {
      setSelectedYear(editingPost.year);
      setTitle(editingPost.title);
      setPublishedDate(editingPost.publishedDate);
      setTagsInput(editingPost.tags.map((t) => `#${t}`).join(", "));
      setSummary(editingPost.summary);
      setCoverImage(editingPost.coverImage ?? null);
      editor.commands.setContent(editingPost.contentHtml || "");
      setEditorHtmlSnapshot(editingPost.contentHtml || "");
    } else {
      setSelectedYear(defaultYear);
      setTitle("");
      setPublishedDate(today);
      setTagsInput("");
      setSummary("");
      setCoverImage(null);
      editor.commands.setContent("");
      setEditorHtmlSnapshot("");
    }
  }, [open, editingPost, defaultYear, editor, draftKey, today]);

  // Auto-save draft to localStorage
  useEffect(() => {
    if (!open) return;
    if (!title && (!editorHtmlSnapshot || editorHtmlSnapshot === "<p></p>")) {
      return;
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            title,
            summary,
            tagsInput,
            publishedDate,
            selectedYear,
            coverImage,
            contentHtml: editorHtmlSnapshot,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [
    open,
    draftKey,
    title,
    summary,
    tagsInput,
    publishedDate,
    selectedYear,
    coverImage,
    editorHtmlSnapshot,
  ]);

  function clearDraft() {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // Ignore
    }
    setHasRestoredDraft(false);
    if (editingPost) {
      setTitle(editingPost.title);
      setSummary(editingPost.summary);
      setTagsInput(editingPost.tags.map((t) => `#${t}`).join(", "));
      setPublishedDate(editingPost.publishedDate);
      setSelectedYear(editingPost.year);
      setCoverImage(editingPost.coverImage ?? null);
      editor?.commands.setContent(editingPost.contentHtml || "");
      setEditorHtmlSnapshot(editingPost.contentHtml || "");
    } else {
      setTitle("");
      setSummary("");
      setTagsInput("");
      setCoverImage(null);
      editor?.commands.setContent("");
      setEditorHtmlSnapshot("");
    }
  }

  function removeSlashTrigger() {
    if (!editor) return;
    const { from } = editor.state.selection;
    const textBefore = editor.state.doc.textBetween(
      Math.max(0, from - 24),
      from,
      "\n"
    );
    const match = /\/([a-z0-9]*)$/i.exec(textBefore);
    if (match) {
      editor
        .chain()
        .focus()
        .deleteRange({ from: from - match[0].length, to: from })
        .run();
    }
    setSlashOpen(false);
  }

  const slashItems: SlashItem[] = useMemo(() => {
    if (!editor) return [];
    const all: SlashItem[] = [
      {
        id: "h1",
        label: "Heading 1",
        hint: "Large section title",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleHeading({ level: 1 }).run();
        },
      },
      {
        id: "h2",
        label: "Heading 2",
        hint: "Subsection title",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleHeading({ level: 2 }).run();
        },
      },
      {
        id: "h3",
        label: "Heading 3",
        hint: "Small heading",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleHeading({ level: 3 }).run();
        },
      },
      {
        id: "bullet",
        label: "Bullet List",
        hint: "Unordered list",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleBulletList().run();
        },
      },
      {
        id: "ordered",
        label: "Numbered List",
        hint: "Ordered steps",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleOrderedList().run();
        },
      },
      {
        id: "checklist",
        label: "Checklist",
        hint: "Interactive tasks",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleTaskList().run();
        },
      },
      {
        id: "code",
        label: "Code Block",
        hint: "Syntax-highlighted snippet",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleCodeBlock().run();
        },
      },
      {
        id: "quote",
        label: "Blockquote",
        hint: "Styled quotation",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().toggleBlockquote().run();
        },
      },
      {
        id: "tip",
        label: "Tip Callout",
        hint: "Highlighted tip box",
        action: () => {
          removeSlashTrigger();
          editor
            .chain()
            .focus()
            .insertContent({
              type: "callout",
              attrs: { variant: "tip" },
              content: [{ type: "paragraph", content: [{ type: "text", text: "Tip: " }] }],
            })
            .run();
        },
      },
      {
        id: "warning",
        label: "Warning Callout",
        hint: "Important caution box",
        action: () => {
          removeSlashTrigger();
          editor
            .chain()
            .focus()
            .insertContent({
              type: "callout",
              attrs: { variant: "warning" },
              content: [{ type: "paragraph", content: [{ type: "text", text: "Warning: " }] }],
            })
            .run();
        },
      },
      {
        id: "table",
        label: "Table (3×3)",
        hint: "Structured data table",
        action: () => {
          removeSlashTrigger();
          editor
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run();
        },
      },
      {
        id: "divider",
        label: "Divider",
        hint: "Horizontal rule",
        action: () => {
          removeSlashTrigger();
          editor.chain().focus().setHorizontalRule().run();
        },
      },
      {
        id: "image",
        label: "Upload Image",
        hint: "From computer drive",
        action: () => {
          removeSlashTrigger();
          imageInputRef.current?.click();
        },
      },
    ];
    if (!slashQuery) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(slashQuery) ||
        item.id.includes(slashQuery)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, slashQuery]);

  if (!open) return null;

  async function handleQuickCreateYear() {
    const parsed = Number.parseInt(quickNewYearValue, 10);
    if (Number.isNaN(parsed) || parsed < 2000 || parsed > 2100) {
      setError("Enter a valid year (2000–2100).");
      return;
    }
    const res = await fetch("/api/years", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year: parsed }),
    });
    if (res.ok) {
      const data = (await res.json()) as { years: number[] };
      setLocalYears(data.years);
      setSelectedYear(parsed);
      setQuickNewYearOpen(false);
    }
  }

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editor) return;
    const url = await uploadAndCompressImage(file);
    if (url) {
      editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    }
  }

  async function handleCoverPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = await uploadAndCompressImage(file);
    if (url) setCoverImage(url);
  }

  function applyLink() {
    if (!editor) return;
    if (!linkUrl.trim()) {
      editor.chain().focus().unsetLink().run();
    } else {
      const href = /^https?:\/\//i.test(linkUrl.trim())
        ? linkUrl.trim()
        : `https://${linkUrl.trim()}`;
      editor.chain().focus().setLink({ href }).run();
    }
    setShowLinkInput(false);
    setLinkUrl("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    setError(null);

    const contentHtml = editor.getHTML();
    if (!title.trim()) {
      setError("Blog title is required.");
      return;
    }
    if (!contentHtml || contentHtml === "<p></p>") {
      setError("Please write some content before publishing.");
      return;
    }

    const tags = tagsInput.split(",").map(normalizeTag).filter(Boolean);

    setSaving(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingPost?.id,
          title: title.trim(),
          summary: summary.trim(),
          contentHtml,
          contentJson: editor.getJSON(),
          coverImage,
          publishedDate,
          year: selectedYear,
          tags,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        post?: BlogPost;
        error?: string;
      };

      if (!res.ok || !data.post) {
        setError(data.error || "Failed to save blog.");
        setSaving(false);
        return;
      }

      try {
        localStorage.removeItem(draftKey);
      } catch {
        // Ignore
      }

      onSaved(data.post);
      onClose();
    } catch {
      setError("Unexpected error saving blog.");
    } finally {
      setSaving(false);
    }
  }

  const wordCount = countWordsFromHtml(editorHtmlSnapshot);
  const readTime = calculateReadTime(editorHtmlSnapshot);
  const isImageSelected = editor?.isActive("image") ?? false;
  const selectedImageAttrs = isImageSelected
    ? editor?.getAttributes("image")
    : null;
  const isInCodeBlock = editor?.isActive("codeBlock") ?? false;
  const isInTable = editor?.isActive("table") ?? false;

  const toolbarBtn = (active = false) =>
    `p-1.5 transition-colors cursor-pointer rounded-[var(--r-xs)] ${
      active
        ? "bg-[var(--primary)] text-[var(--on-primary)]"
        : "text-[var(--body)] hover:text-[var(--ink)] hover:bg-[var(--canvas)]"
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
    >
      <div
        className="w-full max-w-5xl h-[94vh] sm:h-[90vh] flex flex-col bg-[var(--canvas)] border border-[var(--hairline)] overflow-hidden"
        style={{ borderRadius: "var(--r-md)" }}
      >
        {/* Pinned Header */}
        <div
          className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--canvas)]"
          style={{ padding: "var(--sp-sm) var(--sp-xl)" }}
        >
          <div className="flex items-center gap-3">
            <h2
              id="editor-modal-title"
              className="text-[var(--ink)] text-[15px] font-medium"
            >
              {editingPost ? "Edit Article" : "New Article"}
            </h2>
            <span className="font-mono-code text-[11px] text-[var(--mute)] hidden sm:inline">
              {wordCount} words · {readTime}
            </span>
            {hasRestoredDraft && (
              <button
                type="button"
                onClick={clearDraft}
                className="font-mono-code text-[11px] text-[#e2b887] hover:underline cursor-pointer"
              >
                Draft restored (Discard)
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex border border-[var(--hairline)] bg-[var(--canvas-soft)] p-0.5"
              style={{ borderRadius: "var(--r-sm)" }}
            >
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={`inline-flex items-center gap-1 font-mono-code text-[12px] px-2.5 py-1 cursor-pointer transition-colors ${
                  !previewMode
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--body)] hover:text-[var(--ink)]"
                }`}
                style={{ borderRadius: "var(--r-xs)" }}
              >
                <PenLine className="w-3 h-3" />
                <span>Write</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (editor) {
                    setEditorHtmlSnapshot(editor.getHTML());
                  }
                  setPreviewMode(true);
                }}
                className={`inline-flex items-center gap-1 font-mono-code text-[12px] px-2.5 py-1 cursor-pointer transition-colors ${
                  previewMode
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--body)] hover:text-[var(--ink)]"
                }`}
                style={{ borderRadius: "var(--r-xs)" }}
              >
                <Eye className="w-3 h-3" />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer p-1"
              aria-label="Close editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form with Scrollable Middle + Pinned Footer */}
        <form
          onSubmit={handleSave}
          className="flex-1 min-h-0 flex flex-col overflow-hidden"
        >
          <div className="flex-1 min-h-0 overflow-y-auto">
            {previewMode && (
              <div className="max-w-[780px] mx-auto px-5 py-8">
                <p className="font-mono-code text-[12px] text-[var(--mute)] mb-2">
                  {formatOrdinalDate(publishedDate)} · {selectedYear} · {readTime}
                </p>
                <h1 className="text-[var(--ink)] text-[32px] sm:text-[40px] font-normal leading-tight tracking-[-1px] mb-3">
                  {title || "Untitled Article"}
                </h1>
                {summary && (
                  <p className="text-[var(--body)] text-[17px] leading-[26px] mb-4">
                    {summary}
                  </p>
                )}
                {tagsInput.trim() && (
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {tagsInput
                      .split(",")
                      .map(normalizeTag)
                      .filter(Boolean)
                      .map((tag) => (
                        <span
                          key={tag}
                          className="font-mono-code text-[12px] text-[var(--body-strong)] bg-[var(--canvas-soft)] border border-[var(--hairline)] px-2 py-0.5 rounded-[var(--r-sm)]"
                        >
                          #{tag}
                        </span>
                      ))}
                  </div>
                )}
                {coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverImage}
                    alt="Cover"
                    className="w-full max-h-[340px] object-cover border border-[var(--hairline)] mb-6"
                    style={{ borderRadius: "var(--r-md)" }}
                  />
                )}
                <div className="blog-prose pt-4 border-t border-[var(--hairline)]">
                  {editorHtmlSnapshot && editorHtmlSnapshot !== "<p></p>" ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: editorHtmlSnapshot }}
                    />
                  ) : (
                    <p className="font-mono-code text-[13px] text-[var(--mute)]">
                      Nothing written yet — switch to Write to compose your
                      article.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className={previewMode ? "hidden" : ""}>
                {/* Metadata Bar */}
                <div
                  className="space-y-3 border-b border-[var(--hairline)]"
                  style={{ padding: "var(--sp-lg) var(--sp-xl)" }}
                >
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Article Title…"
                    required
                    className="w-full bg-transparent text-[var(--ink)] placeholder:text-[var(--mute)] outline-none text-[22px] sm:text-[28px] font-medium leading-[34px] tracking-[-0.6px]"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-mono-code text-[11px] text-[var(--mute)]">
                          Year Folder
                        </label>
                        <button
                          type="button"
                          onClick={() => setQuickNewYearOpen((v) => !v)}
                          className="font-mono-code text-[11px] text-[var(--body)] hover:text-[var(--ink)] cursor-pointer inline-flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New</span>
                        </button>
                      </div>
                      {quickNewYearOpen ? (
                        <div className="flex gap-1">
                          <input
                            type="number"
                            value={quickNewYearValue}
                            onChange={(e) => setQuickNewYearValue(e.target.value)}
                            className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] px-2 py-1 text-[13px] font-mono-code rounded-[var(--r-sm)]"
                          />
                          <button
                            type="button"
                            onClick={handleQuickCreateYear}
                            className="bg-[var(--primary)] text-[var(--on-primary)] px-2 text-[12px] font-mono-code rounded-[var(--r-sm)] cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      ) : (
                        <select
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(Number(e.target.value))}
                          className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] outline-none text-[13px] font-mono-code px-2 py-1.5 rounded-[var(--r-sm)]"
                        >
                          {localYears.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-[var(--mute)] mb-1">
                        Date ({formatOrdinalDate(publishedDate)})
                      </label>
                      <input
                        type="date"
                        value={publishedDate}
                        onChange={(e) => setPublishedDate(e.target.value)}
                        required
                        className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] outline-none text-[13px] font-mono-code px-2 py-1.5 rounded-[var(--r-sm)]"
                      />
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-[var(--mute)] mb-1">
                        Hashtags
                      </label>
                      <input
                        type="text"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder="#React, #SystemDesign"
                        className="w-full bg-[var(--canvas-soft)] text-[var(--ink)] border border-[var(--hairline)] outline-none text-[13px] font-mono-code px-2 py-1.5 rounded-[var(--r-sm)]"
                      />
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-[var(--mute)] mb-1">
                        Cover Image (optional)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => coverInputRef.current?.click()}
                          className="flex-1 bg-[var(--canvas-soft)] text-[var(--body)] hover:text-[var(--ink)] border border-[var(--hairline)] text-[12px] font-mono-code px-2 py-1.5 rounded-[var(--r-sm)] truncate cursor-pointer text-left"
                        >
                          {coverImage ? "Change Cover" : "Upload Cover…"}
                        </button>
                        {coverImage && (
                          <button
                            type="button"
                            onClick={() => setCoverImage(null)}
                            className="p-1.5 border border-[var(--hairline)] text-[var(--mute)] hover:text-[#e07a7a] rounded-[var(--r-sm)] cursor-pointer"
                            title="Remove cover"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <input
                          ref={coverInputRef}
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={handleCoverPick}
                        />
                      </div>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="One-line summary for list & social cards (optional — auto-generated if empty)"
                    maxLength={180}
                    className="w-full bg-[var(--canvas-soft)] text-[var(--body-strong)] placeholder:text-[var(--mute)] border border-[var(--hairline)] outline-none text-[13px] px-3 py-1.5 rounded-[var(--r-sm)]"
                  />
                </div>

                {/* Sticky Word-Style Toolbar */}
                {editor && (
                  <div
                    className="sticky top-0 z-20 border-b border-[var(--hairline)] bg-[var(--canvas-soft)]"
                    style={{ padding: "6px 14px" }}
                  >
                    <div className="flex flex-wrap items-center gap-1">
                      {/* Block Type Selector */}
                      <select
                        aria-label="Text block style"
                        value={
                          editor.isActive("heading", { level: 1 })
                            ? "h1"
                            : editor.isActive("heading", { level: 2 })
                            ? "h2"
                            : editor.isActive("heading", { level: 3 })
                            ? "h3"
                            : "p"
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === "p") editor.chain().focus().setParagraph().run();
                          if (v === "h1")
                            editor.chain().focus().toggleHeading({ level: 1 }).run();
                          if (v === "h2")
                            editor.chain().focus().toggleHeading({ level: 2 }).run();
                          if (v === "h3")
                            editor.chain().focus().toggleHeading({ level: 3 }).run();
                        }}
                        className="bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline)] text-[12px] font-mono-code px-2 py-1 rounded-[var(--r-xs)] mr-1"
                      >
                        <option value="p">Normal</option>
                        <option value="h1">Heading 1</option>
                        <option value="h2">Heading 2</option>
                        <option value="h3">Heading 3</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        className={toolbarBtn(editor.isActive("bold"))}
                        title="Bold"
                      >
                        <Bold className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        className={toolbarBtn(editor.isActive("italic"))}
                        title="Italic"
                      >
                        <Italic className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleUnderline().run()
                        }
                        className={toolbarBtn(editor.isActive("underline"))}
                        title="Underline"
                      >
                        <UnderlineIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleStrike().run()}
                        className={toolbarBtn(editor.isActive("strike"))}
                        title="Strikethrough"
                      >
                        <Strikethrough className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleCode().run()}
                        className={toolbarBtn(editor.isActive("code"))}
                        title="Inline Code"
                      >
                        <Code className="w-4 h-4" />
                      </button>

                      {/* Color & Highlight */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setShowColorMenu((v) => !v);
                            setShowHighlightMenu(false);
                          }}
                          className={toolbarBtn(showColorMenu)}
                          title="Text Color"
                        >
                          <Palette className="w-4 h-4" />
                        </button>
                        {showColorMenu && (
                          <div className="absolute left-0 top-full mt-1 z-30 flex gap-1.5 p-2 bg-[var(--canvas)] border border-[var(--hairline)] rounded-[var(--r-sm)]">
                            {TEXT_COLORS.map((c) => (
                              <button
                                key={c.value}
                                type="button"
                                onClick={() => {
                                  editor.chain().focus().setColor(c.value).run();
                                  setShowColorMenu(false);
                                }}
                                className="w-5 h-5 rounded-full border border-[var(--hairline)] cursor-pointer"
                                style={{ backgroundColor: c.value }}
                                title={c.label}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setShowHighlightMenu((v) => !v);
                            setShowColorMenu(false);
                          }}
                          className={toolbarBtn(editor.isActive("highlight"))}
                          title="Highlight Marker"
                        >
                          <Highlighter className="w-4 h-4" />
                        </button>
                        {showHighlightMenu && (
                          <div className="absolute left-0 top-full mt-1 z-30 flex items-center gap-1.5 p-2 bg-[var(--canvas)] border border-[var(--hairline)] rounded-[var(--r-sm)]">
                            {HIGHLIGHT_COLORS.map((c) => (
                              <button
                                key={c.value}
                                type="button"
                                onClick={() => {
                                  editor
                                    .chain()
                                    .focus()
                                    .toggleHighlight({ color: c.value })
                                    .run();
                                  setShowHighlightMenu(false);
                                }}
                                className="w-5 h-5 rounded-full border border-[var(--hairline)] cursor-pointer"
                                style={{ backgroundColor: c.value }}
                                title={c.label}
                              />
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                editor.chain().focus().unsetHighlight().run();
                                setShowHighlightMenu(false);
                              }}
                              className="font-mono-code text-[11px] text-[var(--mute)] hover:text-[var(--ink)] px-1 cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>

                      <span className="w-[1px] h-5 bg-[var(--hairline)] mx-1" />

                      {/* Alignment */}
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().setTextAlign("left").run()
                        }
                        className={toolbarBtn(
                          editor.isActive({ textAlign: "left" })
                        )}
                        title="Align Left"
                      >
                        <AlignLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().setTextAlign("center").run()
                        }
                        className={toolbarBtn(
                          editor.isActive({ textAlign: "center" })
                        )}
                        title="Align Center"
                      >
                        <AlignCenter className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().setTextAlign("right").run()
                        }
                        className={toolbarBtn(
                          editor.isActive({ textAlign: "right" })
                        )}
                        title="Align Right"
                      >
                        <AlignRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().setTextAlign("justify").run()
                        }
                        className={toolbarBtn(
                          editor.isActive({ textAlign: "justify" })
                        )}
                        title="Justify"
                      >
                        <AlignJustify className="w-4 h-4" />
                      </button>

                      <span className="w-[1px] h-5 bg-[var(--hairline)] mx-1" />

                      {/* Lists & Checklists */}
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleBulletList().run()
                        }
                        className={toolbarBtn(editor.isActive("bulletList"))}
                        title="Bullet List"
                      >
                        <List className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleOrderedList().run()
                        }
                        className={toolbarBtn(editor.isActive("orderedList"))}
                        title="Numbered List"
                      >
                        <ListOrdered className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleTaskList().run()
                        }
                        className={toolbarBtn(editor.isActive("taskList"))}
                        title="Checklist"
                      >
                        <CheckSquare className="w-4 h-4" />
                      </button>

                      <span className="w-[1px] h-5 bg-[var(--hairline)] mx-1" />

                      {/* Quote, Callout, Code Block, Table, Divider, Link, Image */}
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleBlockquote().run()
                        }
                        className={toolbarBtn(editor.isActive("blockquote"))}
                        title="Blockquote"
                      >
                        <Quote className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor
                            .chain()
                            .focus()
                            .insertContent({
                              type: "callout",
                              attrs: { variant: "note" },
                              content: [
                                {
                                  type: "paragraph",
                                  content: [{ type: "text", text: "Note: " }],
                                },
                              ],
                            })
                            .run()
                        }
                        className={toolbarBtn(editor.isActive("callout"))}
                        title="Insert Callout Box"
                      >
                        <MessageSquareQuote className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleCodeBlock().run()
                        }
                        className={toolbarBtn(isInCodeBlock)}
                        title="Code Block"
                      >
                        <Code2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor
                            .chain()
                            .focus()
                            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                            .run()
                        }
                        className={toolbarBtn(isInTable)}
                        title="Insert Table (3×3)"
                      >
                        <TableIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().setHorizontalRule().run()
                        }
                        className={toolbarBtn(false)}
                        title="Divider"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLinkUrl(editor.getAttributes("link").href || "");
                          setShowLinkInput((v) => !v);
                        }}
                        className={toolbarBtn(editor.isActive("link"))}
                        title="Hyperlink"
                      >
                        <Link2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={uploadingImage}
                        className={toolbarBtn(false)}
                        title="Upload Image from Computer"
                      >
                        <ImagePlus className="w-4 h-4" />
                      </button>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handleImagePick}
                      />

                      {uploadingImage && (
                        <span className="font-mono-code text-[11px] text-[var(--mute)] ml-1">
                          Uploading…
                        </span>
                      )}

                      <div className="ml-auto flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => editor.chain().focus().undo().run()}
                          disabled={!editor.can().undo()}
                          className={`${toolbarBtn(false)} disabled:opacity-30`}
                          title="Undo"
                        >
                          <Undo className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => editor.chain().focus().redo().run()}
                          disabled={!editor.can().redo()}
                          className={`${toolbarBtn(false)} disabled:opacity-30`}
                          title="Redo"
                        >
                          <Redo className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Contextual Bars: Link Input / Code Language / Table Controls / Image Controls */}
                    {showLinkInput && (
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--hairline)]">
                        <input
                          type="url"
                          value={linkUrl}
                          onChange={(e) => setLinkUrl(e.target.value)}
                          placeholder="https://example.com"
                          className="flex-1 bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline)] px-2.5 py-1 text-[12px] font-mono-code rounded-[var(--r-xs)]"
                        />
                        <button
                          type="button"
                          onClick={applyLink}
                          className="bg-[var(--primary)] text-[var(--on-primary)] text-[12px] font-mono-code px-3 py-1 rounded-[var(--r-xs)] cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    )}

                    {isInCodeBlock && (
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--hairline)]">
                        <span className="font-mono-code text-[11px] text-[var(--mute)]">
                          Language:
                        </span>
                        <select
                          value={
                            editor.getAttributes("codeBlock").language ||
                            "typescript"
                          }
                          onChange={(e) =>
                            editor
                              .chain()
                              .focus()
                              .updateAttributes("codeBlock", {
                                language: e.target.value,
                              })
                              .run()
                          }
                          className="bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline)] text-[12px] font-mono-code px-2 py-0.5 rounded-[var(--r-xs)]"
                        >
                          {CODE_LANGUAGES.map((lang) => (
                            <option key={lang} value={lang}>
                              {lang}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {isInTable && (
                      <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-[var(--hairline)] font-mono-code text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            editor.chain().focus().addRowAfter().run()
                          }
                          className="px-2 py-0.5 border border-[var(--hairline)] text-[var(--body)] hover:text-[var(--ink)] rounded-[var(--r-xs)] cursor-pointer"
                        >
                          + Row
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            editor.chain().focus().addColumnAfter().run()
                          }
                          className="px-2 py-0.5 border border-[var(--hairline)] text-[var(--body)] hover:text-[var(--ink)] rounded-[var(--r-xs)] cursor-pointer"
                        >
                          + Column
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            editor.chain().focus().deleteTable().run()
                          }
                          className="px-2 py-0.5 border border-[#e07a7a]/60 text-[#e07a7a] rounded-[var(--r-xs)] cursor-pointer"
                        >
                          Delete Table
                        </button>
                      </div>
                    )}

                    {isImageSelected && selectedImageAttrs && (
                      <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-[var(--hairline)] font-mono-code text-[11px]">
                        <span className="text-[var(--mute)]">Width:</span>
                        {["25%", "50%", "75%", "100%"].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() =>
                              editor
                                .chain()
                                .focus()
                                .updateAttributes("image", { width: w })
                                .run()
                            }
                            className={`px-2 py-0.5 border rounded-[var(--r-xs)] cursor-pointer ${
                              selectedImageAttrs.width === w
                                ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]"
                                : "border-[var(--hairline)] text-[var(--body)]"
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                        <span className="text-[var(--mute)] ml-2">Align:</span>
                        {(["left", "center", "right"] as const).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() =>
                              editor
                                .chain()
                                .focus()
                                .updateAttributes("image", { align: a })
                                .run()
                            }
                            className={`px-2 py-0.5 border rounded-[var(--r-xs)] cursor-pointer capitalize ${
                              selectedImageAttrs.align === a
                                ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]"
                                : "border-[var(--hairline)] text-[var(--body)]"
                            }`}
                          >
                            {a}
                          </button>
                        ))}
                        <input
                          type="text"
                          value={selectedImageAttrs.caption || ""}
                          onChange={(e) =>
                            editor
                              .chain()
                              .focus()
                              .updateAttributes("image", {
                                caption: e.target.value,
                              })
                              .run()
                          }
                          placeholder="Image caption…"
                          className="flex-1 min-w-[140px] bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline)] px-2 py-0.5 rounded-[var(--r-xs)]"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Selection Bubble Menu */}
                {editor && (
                  <BubbleMenu
                    editor={editor}
                    tippyOptions={{ duration: 120 }}
                    shouldShow={({ state }) =>
                      !state.selection.empty && !editor.isActive("image")
                    }
                  >
                    <div className="flex items-center gap-0.5 bg-[var(--canvas)] border border-[var(--hairline)] p-1 rounded-[var(--r-sm)]">
                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        className={toolbarBtn(editor.isActive("bold"))}
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        className={toolbarBtn(editor.isActive("italic"))}
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editor.chain().focus().toggleUnderline().run()
                        }
                        className={toolbarBtn(editor.isActive("underline"))}
                      >
                        <UnderlineIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editor.chain().focus().toggleCode().run()}
                        className={toolbarBtn(editor.isActive("code"))}
                      >
                        <Code className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </BubbleMenu>
                )}

                {/* Slash Command Menu */}
                {slashOpen && slashItems.length > 0 && (
                  <div className="mx-5 mt-2 max-w-xs bg-[var(--canvas-soft)] border border-[var(--hairline)] rounded-[var(--r-md)] p-1.5 z-30">
                    <p className="font-mono-code text-[10px] uppercase text-[var(--mute)] px-2 py-1">
                      Slash Commands
                    </p>
                    <div className="max-h-52 overflow-y-auto space-y-0.5">
                      {slashItems.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.action}
                          className={`w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-[var(--r-xs)] cursor-pointer transition-colors ${
                            idx === slashIndex
                              ? "bg-[var(--primary)] text-[var(--on-primary)]"
                              : "text-[var(--ink)] hover:bg-[var(--canvas)]"
                          }`}
                        >
                          <span className="text-[13px] font-medium">
                            {item.label}
                          </span>
                          <span
                            className={`font-mono-code text-[11px] ${
                              idx === slashIndex
                                ? "text-[var(--on-primary)]/70"
                                : "text-[var(--mute)]"
                            }`}
                          >
                            {item.hint}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Editor Canvas */}
                <div className="bg-[var(--canvas)] min-h-[300px] pb-10">
                  <EditorContent editor={editor} />
                </div>
            </div>
          </div>

          {/* Pinned Footer */}
          <div
            className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--canvas)]"
            style={{ padding: "var(--sp-sm) var(--sp-xl)" }}
          >
            <div className="min-w-0">
              {error && (
                <p className="text-[13px] text-[#e07a7a] font-mono-code">
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-center gap-[var(--sp-sm)]">
              <button
                type="button"
                onClick={onClose}
                className="text-[var(--body)] hover:text-[var(--ink)] text-[14px] font-medium cursor-pointer transition-colors"
                style={{
                  padding: "var(--sp-sm) var(--sp-lg)",
                  borderRadius: "var(--r-sm)",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="bg-[var(--primary)] text-[var(--on-primary)] text-[14px] font-medium cursor-pointer hover:opacity-90 disabled:opacity-50 transition-opacity"
                style={{
                  padding: "var(--sp-sm) var(--sp-lg)",
                  borderRadius: "var(--r-sm)",
                }}
              >
                {saving
                  ? "Publishing…"
                  : editingPost
                  ? "Save Changes"
                  : "Publish Blog"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
