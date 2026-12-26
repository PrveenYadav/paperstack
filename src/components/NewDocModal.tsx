"use client";

import React, { useState } from "react";
import { X, Upload, Loader2, Maximize2, Minimize2, Sparkles } from "lucide-react";
import { DocType, FolderItem } from "@/types/paperstack";
import { uploadImageWithImageKit } from "@/lib/imagekit";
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
    folderId: string | null;
    tags: string[];
  }) => Promise<void>;
}

export function NewDocModal({
  open,
  folders,
  onClose,
  onCreate,
}: NewDocModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<DocType>("MARKDOWN");
  const [folderId, setFolderId] = useState<string>("");
  const [tagsText, setTagsText] = useState("");
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  if (!open) return null;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const res = await uploadImageWithImageKit(file);
      setMediaUrl(res.url);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
    } finally {
      setUploadingImg(false);
    }
  };

  const handleAiDraft = async () => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const finalTitle = title.trim() || "Untitled document";
      let finalContent = content;
      if (!finalContent) {
        if (type === "HTML") {
          finalContent =
            "<!doctype html><html><body><h1>Hello</h1><p>Start building.</p></body></html>";
        } else if (type === "RICHTEXT" || type === "PDF") {
          finalContent = `<h1>${finalTitle}</h1><p>Start writing…</p>`;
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
        } else if (type === "PAGE" || type === "CANVAS") {
          finalContent = "";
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
        folderId: folderId || null,
        tags,
      });

      setTitle("");
      setDescription("");
      setContent("");
      setMediaUrl(null);
      setTagsText("");
      setFolderId("");
      setAiPrompt("");
      setFullScreen(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-2 sm:p-4">
      <div
        className={`flex flex-col bg-[var(--panel)] border border-[var(--line)] shadow-2xl overflow-hidden transition-all ${
          fullScreen
            ? "w-full h-full rounded-none sm:rounded-[16px]"
            : "w-full max-w-[680px] max-h-[92vh] rounded-[20px]"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)] shrink-0">
          <strong className="text-base font-bold">Create document</strong>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFullScreen((v) => !v)}
              title={fullScreen ? "Exit fullscreen" : "Fullscreen"}
              className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
            >
              {fullScreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto subtle-scrollbar p-5 flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-bold text-[var(--muted)]">Title</label>
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untitled document"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-bold text-[var(--muted)]">
                Description <span className="font-normal opacity-75">(optional)</span>
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A short description"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-bold text-[var(--muted)]">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DocType)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="MARKDOWN">Markdown</option>
                <option value="PAGE">Block Page (Notion-like)</option>
                <option value="CANVAS">Canvas (tldraw)</option>
                <option value="HTML">HTML / Webpage</option>
                <option value="RICHTEXT">Docs (Rich Text)</option>
                <option value="SHEET">Sheets (Spreadsheet)</option>
                <option value="SLIDE">Slides (Presentation)</option>
                <option value="IMAGE">Image (ImageKit)</option>
                <option value="PDF">PDF</option>
              </select>
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-bold text-[var(--muted)]">Folder</label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="">No folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-bold text-[var(--muted)]">
                Tags <span className="font-normal opacity-75">(comma)</span>
              </label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="work, ideas"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Gemini AI Draft Helper */}
          {(type === "MARKDOWN" || type === "SLIDE" || type === "RICHTEXT") && (
            <div className="p-3 rounded-xl bg-[var(--accent-light)] border border-[var(--accent)]/25 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <input
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask Gemini AI to draft this note (e.g. 'Study plan for linear algebra')…"
                  className="flex-1 bg-[var(--panel)] px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleAiDraft}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-50"
                >
                  {aiLoading && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{aiLoading ? "Drafting…" : "AI Draft"}</span>
                </button>
              </div>
              {aiError && (
                <p className="text-[11px] text-[var(--danger)] font-medium">
                  {aiError}
                </p>
              )}
            </div>
          )}

          {type === "IMAGE" ? (
            <div className="grid gap-2">
              <label className="text-xs font-bold text-[var(--muted)]">
                Upload Image (ImageKit CDN)
              </label>
              <label className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-[var(--line-strong)] rounded-xl bg-[var(--panel2)] cursor-pointer hover:border-[var(--accent)]">
                {uploadingImg ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
                ) : mediaUrl ? (
                  <img
                    src={mediaUrl}
                    alt="Preview"
                    className="max-h-40 rounded-lg object-contain"
                  />
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-[var(--accent)]" />
                    <span className="text-xs text-[var(--muted)]">
                      Click to choose an image (.png, .jpg, .webp)
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImagePick}
                />
              </label>
            </div>
          ) : type === "PAGE" || type === "CANVAS" ? (
            <div className="p-4 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-xs text-[var(--muted)]">
              {type === "CANVAS" ? (
                <>
                  Creates an infinite <strong>tldraw Canvas</strong> for
                  sketching, diagrams, sticky notes, arrows, and visual
                  brainstorming.
                </>
              ) : (
                <>
                  Creates an interactive <strong>Notion-like Block Page</strong>{" "}
                  with collapsible & nested toggles, checklists, YouTube embeds,
                  callouts, and inline tables.
                </>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-1.5 min-h-[180px]">
              <label className="text-xs font-bold text-[var(--muted)]">
                Starting content (Syntax Highlighted)
              </label>
              <div className="flex-1 min-h-[180px] rounded-xl border border-[var(--line)] overflow-hidden flex flex-col">
                <CodeEditor
                  value={content}
                  language={type === "HTML" ? "HTML" : "MARKDOWN"}
                  onChange={setContent}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--line)] shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--panel2)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImg}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold shadow-md shadow-[#5b5ce2]/25 hover:opacity-90 disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? "Creating…" : "Create"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
