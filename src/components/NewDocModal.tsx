"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  X,
  Upload,
  Loader2,
  Maximize2,
  Minimize2,
  Sparkles,
  Lock,
  FileText,
  Blocks,
  PenTool,
  FileCode2,
  Type,
  Table2,
  Presentation,
  Image as ImageIcon,
  FileSpreadsheet,
  Folder,
  Tag,
  FilePlus2,
  LayoutGrid,
  CheckCircle2,
  Code2,
} from "lucide-react";
import { DocType, FolderItem } from "@/types/paperstack";
import { uploadImageWithImageKit } from "@/lib/imagekit";
import { detectCodeLanguage } from "@/lib/codeLang";
import {
  parseDocxToHtml,
  parsePptxToSlidesMarkdown,
  parseXlsxToSheetData,
} from "@/lib/officeParser";
import { CodeEditor } from "./CodeEditor";

interface NewDocModalProps {
  open: boolean;
  folders: FolderItem[];
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    type: DocType;
    content: string;
    mediaUrl?: string | null;
    pdfData?: string | null;
    folderId: string | null;
    tags: string[];
  }) => Promise<void>;
}

const ALL_FORMATS: Array<{
  type: DocType;
  label: string;
  desc: string;
  color: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "MARKDOWN", label: "Markdown", desc: "Syntax & AI draft", color: "text-[#c2410c]", Icon: FileText },
  { type: "PAGE", label: "Block Page", desc: "Slash & toggles", color: "text-[#6d28d9]", Icon: Blocks },
  { type: "CANVAS", label: "Canvas", desc: "Excalidraw, Miro", color: "text-[#0f766e]", Icon: PenTool },
  { type: "HTML", label: "HTML", desc: "Live web markup", color: "text-[#2563eb]", Icon: FileCode2 },
  { type: "CODE", label: "Code", desc: "IDE, 100+ langs", color: "text-[#059669]", Icon: Code2 },
  { type: "RICHTEXT", label: "Docs", desc: "Rich text editor", color: "text-[#0284c7]", Icon: Type },
  { type: "SHEET", label: "Sheets", desc: "Grid & tables", color: "text-[#16a34a]", Icon: Table2 },
  { type: "SLIDE", label: "Slides", desc: "Deck presenter", color: "text-[#ea580c]", Icon: Presentation },
  { type: "IMAGE", label: "Image", desc: "Upload media", color: "text-[#db2777]", Icon: ImageIcon },
  { type: "PDF", label: "PDF", desc: "Upload document", color: "text-[#dc2626]", Icon: FileSpreadsheet },
];

export function NewDocModal({
  open,
  folders,
  onClose,
  onCreate,
}: NewDocModalProps) {
  const { isSignedIn } = useUser();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<DocType>("MARKDOWN");
  const [showAllFormats, setShowAllFormats] = useState(false);
  const [canvasEngine, setCanvasEngine] = useState<"excalidraw" | "miro" | "tldraw">("excalidraw");
  const [folderId, setFolderId] = useState<string>("");
  const [tagsText, setTagsText] = useState("");
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [pdfData, setPdfData] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [contentMode, setContentMode] = useState<"write" | "upload">("write");
  const [submitting, setSubmitting] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  if (!open) return null;

  const processFile = async (file: File) => {
    if (type === "IMAGE") {
      if (!file.type.startsWith("image/")) return;
      setUploadingFile(true);
      try {
        const res = await uploadImageWithImageKit(file);
        setMediaUrl(res.url);
        if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      } finally {
        setUploadingFile(false);
      }
      return;
    }

    if (type === "PDF") {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return;
      setUploadingFile(true);
      const reader = new FileReader();
      reader.onload = () => {
        setPdfData(String(reader.result || ""));
        setPdfFileName(file.name);
        if (!title) setTitle(file.name.replace(/\.pdf$/i, ""));
        setUploadingFile(false);
      };
      reader.onerror = () => setUploadingFile(false);
      reader.readAsDataURL(file);
      return;
    }

    // Writeable + uploadable formats: load file straight into the editor
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    setUploadingFile(true);
    try {
      if (!title) setTitle(file.name);
      if (ext === "docx") {
        setContent(await parseDocxToHtml(file));
      } else if (ext === "pptx") {
        setContent(await parsePptxToSlidesMarkdown(file));
      } else if (ext === "xlsx") {
        setContent(JSON.stringify(await parseXlsxToSheetData(file)));
      } else {
        setContent((await file.text()).replace(/\u0000/g, ""));
      }
      setContentMode("write");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleAiDraft = async () => {
    if (!isSignedIn) {
      setAiError("Sign in required to use Gemini AI Draft.");
      return;
    }
    if (!aiPrompt.trim() && !title.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "draft",
          title: title.trim() || aiPrompt.trim(),
          prompt: aiPrompt.trim() || title.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "AI request failed");
      } else {
        setContent(data.result || "");
        if (!title.trim() && aiPrompt.trim()) {
          setTitle(aiPrompt.trim().slice(0, 60));
        }
      }
    } catch {
      setAiError("Failed to connect to AI service");
    } finally {
      setAiLoading(false);
    }
  };

  const doCreate = async () => {
    if (submitting || uploadingFile) return;
    setSubmitting(true);
    try {
      const finalTitle = title.trim() || "Untitled document";
      let finalContent = content;
      if (!finalContent) {
        if (type === "HTML") {
          finalContent =
            "<!doctype html><html><body><h1>Hello</h1><p>Start building.</p></body></html>";
        } else if (type === "RICHTEXT") {
          finalContent = `<h1>${finalTitle}</h1><p>Start writing…</p>`;
        } else if (type === "PDF") {
          finalContent = pdfFileName || finalTitle;
        } else if (type === "SHEET") {
          finalContent = JSON.stringify([
            ["Item", "Category", "Status", "Notes"],
            ["Task 1", "General", "Planned", ""],
            ["Task 2", "General", "In Progress", ""],
          ]);
        } else if (type === "SLIDE") {
          finalContent = `# ${finalTitle}\n\nSubtitle or presenter notes\n\n---\n\n## Key Points\n\n- Point one\n- Point two\n- Point three\n\n---\n\n## Thank You\n\nQuestions?`;
        } else if (type === "IMAGE") {
          finalContent = description.trim() || finalTitle;
        } else if (type === "PAGE") {
          finalContent = "";
        } else if (type === "CODE") {
          finalContent = `// ${finalTitle}\nconsole.log("Hello Paperstack");\n`;
        } else if (type === "CANVAS") {
          finalContent =
            canvasEngine === "miro"
              ? JSON.stringify({
                  engine: "miro",
                  fabricVersion: 7,
                  scene: { version: "7.4.0", objects: [] },
                  grid: "dots",
                })
              : canvasEngine === "tldraw"
              ? JSON.stringify({ engine: "tldraw" })
              : JSON.stringify({ engine: "excalidraw", elements: [] });
        } else {
          finalContent = `# ${finalTitle}\n\nStart writing…`;
        }
      }
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      await onCreate({
        title: finalTitle,
        description: description.trim(),
        type,
        content: finalContent,
        mediaUrl: type === "IMAGE" ? mediaUrl : null,
        pdfData: type === "PDF" ? pdfData : null,
        folderId: folderId || null,
        tags,
      });

      setTitle("");
      setDescription("");
      setContent("");
      setMediaUrl(null);
      setPdfData(null);
      setPdfFileName("");
      setTagsText("");
      setFolderId("");
      setAiPrompt("");
      setFullScreen(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doCreate();
  };

  const isUploadOnly = type === "IMAGE" || type === "PDF";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            void doCreate();
          }
        }}
        className={`flex flex-col bg-[var(--panel)] border border-[var(--line)] shadow-2xl overflow-hidden transition-all ${
          fullScreen
            ? "w-full h-full rounded-none sm:rounded-[18px]"
            : "w-full max-w-[780px] max-h-[94vh] rounded-[22px]"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--line)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[var(--text)] text-[var(--bg)] grid place-items-center">
              <FilePlus2 className="w-3.5 h-3.5" />
            </div>
            <strong className="text-sm font-bold">Create new note</strong>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFullScreen((v) => !v)}
              title={fullScreen ? "Exit fullscreen" : "Fullscreen"}
              className="w-7 h-7 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
            >
              {fullScreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto subtle-scrollbar p-4 sm:p-5 flex flex-col gap-3"
        >
          {/* Unified Horizontal Format Cards + View All Toggle */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                Choose Format
              </span>
              <button
                type="button"
                onClick={() => setShowAllFormats((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                <LayoutGrid className="w-3 h-3" />
                <span>{showAllFormats ? "Single row" : "View all"}</span>
              </button>
            </div>
            <div
              className={
                showAllFormats
                  ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2"
                  : "flex gap-2 overflow-x-auto no-scrollbar pb-1 snap-x"
              }
            >
              {ALL_FORMATS.map(({ type: fType, label, desc, color, Icon }) => {
                const active = type === fType;
                return (
                  <button
                    key={fType}
                    type="button"
                    onClick={() => setType(fType)}
                    className={`snap-start p-2.5 rounded-xl border text-left transition ${
                      showAllFormats ? "w-full" : "w-[138px] shrink-0"
                    } ${
                      active
                        ? "border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-light)]/35"
                        : "border-[var(--line)] bg-[var(--panel)] hover:border-[var(--line-strong)]"
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-1.5 ${color}`} />
                    <div className="text-xs font-bold leading-tight truncate">
                      {label}
                    </div>
                    <div className="text-[10px] text-[var(--muted)] truncate mt-0.5">
                      {desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-1">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled document"
              className="font-editorial w-full text-xl sm:text-2xl font-normal bg-transparent outline-none placeholder:text-[var(--muted)]/60"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a short description (optional)…"
              className="w-full text-xs bg-transparent outline-none text-[var(--muted)] placeholder:text-[var(--muted)]/70"
            />
          </div>

          {/* Folder & Tags Pills */}
          <div className="flex flex-wrap items-center gap-2 pb-2.5 border-b border-[var(--line)]">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--panel2)] border border-[var(--line)] text-xs">
              <Folder className="w-3 h-3 text-[var(--accent)] shrink-0" />
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="bg-transparent outline-none text-[11px] font-semibold pr-1"
              >
                <option value="">No folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--panel2)] border border-[var(--line)] text-xs min-w-[180px] flex-1 max-w-xs">
              <Tag className="w-3 h-3 text-[var(--muted)] shrink-0" />
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Add tags (work, ideas)…"
                className="bg-transparent outline-none text-[11px] w-full"
              />
            </label>
          </div>

          {/* Gemini AI Draft Helper */}
          {(type === "MARKDOWN" || type === "SLIDE" || type === "RICHTEXT" || type === "CODE") &&
            (isSignedIn ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2 p-1.5 pl-2.5 rounded-xl bg-[var(--panel2)]/70 border border-[var(--line)]">
                  <div className="w-6 h-6 rounded-full bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center shrink-0">
                    <Sparkles className="w-3 h-3" />
                  </div>
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask Gemini AI to draft this note…"
                    className="flex-1 bg-transparent text-xs outline-none min-w-0"
                  />
                  <button
                    type="button"
                    onClick={handleAiDraft}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--text)] text-[var(--bg)] text-[11px] font-semibold hover:opacity-90 disabled:opacity-50 shrink-0"
                  >
                    {aiLoading && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>{aiLoading ? "Drafting…" : "AI Draft"}</span>
                  </button>
                </div>
                {aiError && (
                  <p className="text-[11px] text-[var(--danger)] font-medium pl-2">
                    {aiError}
                  </p>
                )}
              </div>
            ) : (
              <div className="px-3 py-2 rounded-xl bg-[var(--panel2)] border border-[var(--line)] flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Sign in to draft notes with Gemini AI</span>
                </span>
                <Link
                  href="/sign-in"
                  className="text-[var(--accent)] font-semibold hover:underline shrink-0"
                >
                  Sign in
                </Link>
              </div>
            ))}

          {/* Content Area: Drag & Drop Upload for PDF/IMAGE, Engine Picker for CANVAS, Editor for others */}
          {isUploadOnly ? (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void processFile(f);
              }}
              className={`flex flex-col items-center justify-center gap-2 p-7 border-2 border-dashed rounded-2xl cursor-pointer transition ${
                isDragOver
                  ? "border-[var(--accent)] bg-[var(--accent-light)]/40"
                  : "border-[var(--line-strong)] bg-[var(--panel2)]/50 hover:border-[var(--accent)]"
              }`}
            >
              {uploadingFile ? (
                <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
              ) : type === "IMAGE" && mediaUrl ? (
                <img
                  src={mediaUrl}
                  alt="Preview"
                  className="max-h-36 rounded-lg object-contain"
                />
              ) : type === "PDF" && pdfData ? (
                <div className="flex flex-col items-center gap-1 text-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500" />
                  <span className="text-xs font-bold">{pdfFileName}</span>
                  <span className="text-[11px] text-[var(--muted)]">
                    Click or drop another PDF to replace
                  </span>
                </div>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-full bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold">
                    Drag &amp; drop your {type === "PDF" ? "PDF" : "image"} here, or click to browse
                  </div>
                  <span className="text-[11px] text-[var(--muted)]">
                    {type === "PDF" ? "Supports .pdf files" : "Supports .png, .jpg, .webp, .gif"}
                  </span>
                </>
              )}
              <input
                type="file"
                accept={type === "PDF" ? "application/pdf,.pdf" : "image/*"}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void processFile(f);
                  e.target.value = "";
                }}
              />
            </label>
          ) : type === "CANVAS" ? (
            <div className="p-3.5 rounded-2xl bg-[var(--panel2)]/60 border border-[var(--line)] text-xs text-[var(--muted)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[var(--text)]">Canvas Engine</span>
                <div className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[var(--panel)] p-0.5">
                  {(
                    [
                      { id: "excalidraw", label: "Excalidraw (Default)" },
                      { id: "miro", label: "Miro Board (Fabric.js)" },
                      { id: "tldraw", label: "tldraw" },
                    ] as const
                  ).map((eng) => (
                    <button
                      key={eng.id}
                      type="button"
                      onClick={() => setCanvasEngine(eng.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        canvasEngine === eng.id
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {eng.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px]">
                {canvasEngine === "miro"
                  ? "Fabric.js Miro infinite board with drag & drop sticky notes, cards, shapes, images, freehand pen, and PNG/SVG export."
                  : canvasEngine === "excalidraw"
                  ? "Open-source Excalidraw whiteboard (no license required) for diagrams, sketches, and wireframes."
                  : "Infinite tldraw Canvas for sketching, sticky notes, and brainstorming."}
              </p>
            </div>
          ) : type === "PAGE" ? (
            <div className="p-3.5 rounded-2xl bg-[var(--panel2)]/60 border border-[var(--line)] text-xs text-[var(--muted)]">
              Creates a <strong>Notion-style Block Page</strong> with slash commands (
              <code>/</code>), nested toggles, checklists, syntax-highlighted code blocks, and tables.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--panel2)]/70 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setContentMode("write")}
                  className={`px-3 py-1 rounded-md transition ${
                    contentMode === "write"
                      ? "bg-[var(--panel)] text-[var(--text)] shadow-xs"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setContentMode("upload")}
                  className={`px-3 py-1 rounded-md transition ${
                    contentMode === "upload"
                      ? "bg-[var(--panel)] text-[var(--text)] shadow-xs"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Upload file
                </button>
              </div>

              {contentMode === "upload" ? (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) void processFile(f);
                  }}
                  className={`flex flex-col items-center justify-center gap-2 h-[165px] border-2 border-dashed rounded-2xl cursor-pointer transition ${
                    isDragOver
                      ? "border-[var(--accent)] bg-[var(--accent-light)]/40"
                      : "border-[var(--line-strong)] bg-[var(--panel2)]/50 hover:border-[var(--accent)]"
                  }`}
                >
                  {uploadingFile ? (
                    <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-[var(--accent)]" />
                      <span className="text-xs font-semibold">
                        Drag &amp; drop a file to load into editor, or click to browse
                      </span>
                      <span className="text-[11px] text-[var(--muted)]">
                        Auto-detects language &amp; opens in editor
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void processFile(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              ) : type === "HTML" || type === "MARKDOWN" || type === "CODE" || type === "SLIDE" ? (
                <div className="flex flex-col h-[170px] sm:h-[195px] rounded-2xl border border-[var(--line)] overflow-hidden bg-[var(--panel)]">
                  <div className="flex-1 min-h-0 flex flex-col">
                    <CodeEditor
                      value={content}
                      language={
                        type === "HTML"
                          ? "html"
                          : type === "CODE"
                          ? detectCodeLanguage(content, title, description)
                          : "markdown"
                      }
                      onChange={setContent}
                    />
                  </div>
                </div>
              ) : (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={5}
                  placeholder={
                    type === "SHEET"
                      ? "Paste CSV rows (e.g. Name,Role,Status) or leave blank for a starter sheet…"
                      : "Write your document content here, or leave blank to open in the Rich Text editor…"
                  }
                  className="w-full p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] text-xs outline-none focus:border-[var(--accent)] resize-none leading-relaxed"
                />
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--line)] shrink-0">
            <span className="hidden sm:inline font-mono text-[11px] text-[var(--muted)]">
              ⌘ + Enter to create
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-xl border border-[var(--line)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingFile}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shadow-sm hover:opacity-90 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? "Creating…" : "Create Note"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
