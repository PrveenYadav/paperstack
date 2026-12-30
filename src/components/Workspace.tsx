"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  ArrowLeft,
  Copy,
  Download,
  Globe,
  List,
  Trash2,
  Upload,
  X,
  Check,
  Folder,
  Hash,
  CheckCircle2,
  Loader2,
  Maximize2,
  Minimize2,
  ExternalLink,
  Image as ImageIcon,
  MoreHorizontal,
  Sparkles,
  Lock,
  BookmarkPlus,
  Plus,
} from "lucide-react";
import { DocumentItem, FolderItem, SavedAiNote } from "@/types/paperstack";
import {
  extractHeadingsFromHtml,
  getDocumentStats,
  renderMarkdown,
} from "@/lib/markdown";
import { detectCodeLanguage } from "@/lib/codeLang";
import {
  exportCanvasAsHtml,
  exportCodeAsHtml,
  exportNotionPageAsHtml,
  getExtensionForLang,
} from "@/lib/exportHtml";
import { cacheDocument, clientCache, removeCachedDocument } from "@/lib/cache";
import { uploadImageWithImageKit } from "@/lib/imagekit";
import {
  deleteGuestDoc,
  getGuestDoc,
  loadGuestFolders,
  updateGuestDoc,
} from "@/lib/localStore";
import { CodeEditor } from "./CodeEditor";
import { RichTextEditor } from "./RichTextEditor";
import { SheetEditor, parseSheetData } from "./SheetEditor";
import { SlideViewer } from "./SlideViewer";
import {
  NotionPageEditor,
  markdownToPageBlocks,
  parsePageBlocks,
} from "./NotionPageEditor";
import { ImageZoomViewer } from "./ImageZoomViewer";
import { EmptyPdfIllustration } from "./EmptyIllustration";
import CanvasEditor, { detectCanvasEngine } from "./CanvasEditor";

type ViewMode = "preview" | "edit" | "split";
type WidthMode = "standard" | "wide" | "full";

const SPLIT_KEY = "paperstack-split-pos";
const ZOOM_KEY = "paperstack-zoom";

export function Workspace({ documentId }: { documentId: string }) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const isGuestDoc = documentId.startsWith("local-");

  const [doc, setDoc] = useState<DocumentItem | null>(
    () => clientCache.docById[documentId] ?? null
  );
  const [folders, setFolders] = useState<FolderItem[]>(
    () => clientCache.folders ?? []
  );
  const [loading, setLoading] = useState<boolean>(
    () => !clientCache.docById[documentId]
  );
  const [saveStatus, setSaveStatus] = useState<"Saved" | "Saving…">("Saved");

  const [mode, setMode] = useState<ViewMode>("preview");
  const [widthMode, setWidthMode] = useState<WidthMode>("standard");
  const [focusMode, setFocusMode] = useState(false);
  const [zoom, setZoom] = useState<number>(100);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [syncScroll, setSyncScroll] = useState(true);
  const [codeLangOverride, setCodeLangOverride] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(`paperstack-code-lang-${documentId}`);
  });

  const [tocOpen, setTocOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [metaOpen, setMetaOpen] = useState(false);
  const [codeExportOpen, setCodeExportOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [goingBack, setGoingBack] = useState(false);
  const [togglingShare, setTogglingShare] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  // AI Assistant state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTab, setAiTab] = useState<"generate" | "saved">("generate");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiAction, setAiAction] = useState<string>("highlights");
  const [aiError, setAiError] = useState<string | null>(null);
  const [manualNoteInput, setManualNoteInput] = useState("");
  const [deleteAiNoteTarget, setDeleteAiNoteTarget] = useState<SavedAiNote | null>(null);
  const [tagsInput, setTagsInput] = useState(
    () => clientCache.docById[documentId]?.tags.map((t) => t.tag.name).join(", ") ?? ""
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const wsBodyRef = useRef<HTMLDivElement>(null);
  const splitterRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const codeEditorRef = useRef<ReactCodeMirrorRef | null>(null);
  const syncingScrollRef = useRef<"editor" | "preview" | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2200);
  };

  useEffect(() => {
    const savedZoom = parseInt(localStorage.getItem(ZOOM_KEY) || "100", 10);
    if (!Number.isNaN(savedZoom)) {
      setZoom(savedZoom);
      document.documentElement.style.setProperty("--zoom-val", String(savedZoom));
    }
    const savedSplit = parseFloat(localStorage.getItem(SPLIT_KEY) || "50");
    if (!Number.isNaN(savedSplit)) setSplitPct(savedSplit);
    if (new URLSearchParams(window.location.search).get("focus") === "1") {
      setFocusMode(true);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && focusMode) {
        setFocusMode(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode]);

  // Convert base64 PDF Data URL to a reliable Blob URL for iframe rendering
  useEffect(() => {
    if (!doc?.pdfData) {
      setPdfBlobUrl(null);
      return;
    }
    let revoked = false;
    let objectUrl: string | null = null;
    fetch(doc.pdfData)
      .then((res) => res.blob())
      .then((blob) => {
        if (revoked) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!revoked) setPdfBlobUrl(doc.pdfData || null);
      });
    return () => {
      revoked = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc?.pdfData]);

  useEffect(() => {
    if (!isLoaded) return;
    let active = true;

    if (isGuestDoc || !isSignedIn) {
      const localDoc = getGuestDoc(documentId);
      if (!localDoc) {
        router.push("/");
        return;
      }
      setDoc(localDoc);
      setTagsInput(localDoc.tags.map((t) => t.tag.name).join(", "));
      setFolders(loadGuestFolders());
      cacheDocument(localDoc);
      setLoading(false);
      return;
    }

    (async () => {
      if (!clientCache.docById[documentId]) setLoading(true);
      const [docRes, foldersRes] = await Promise.all([
        fetch(`/api/documents/${documentId}`),
        clientCache.folders ? Promise.resolve(null) : fetch("/api/folders"),
      ]);
      if (!active) return;
      if (!docRes.ok) {
        router.push("/");
        return;
      }
      const data: DocumentItem = await docRes.json();
      cacheDocument(data);
      setDoc(data);
      setTagsInput(data.tags.map((t) => t.tag.name).join(", "));
      if (foldersRes && foldersRes.ok) {
        const f = await foldersRes.json();
        clientCache.folders = f;
        setFolders(f);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [documentId, isLoaded, isSignedIn, isGuestDoc, router]);

  const scheduleSave = (
    patch: Omit<Partial<DocumentItem>, "tags"> & { tags?: string[] }
  ) => {
    setSaveStatus("Saving…");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      if (isGuestDoc || !isSignedIn) {
        const updated = updateGuestDoc(documentId, patch);
        if (updated) {
          cacheDocument(updated);
          setDoc((prev) =>
            prev
              ? {
                  ...prev,
                  folder: updated.folder,
                  tags: updated.tags,
                  updatedAt: updated.updatedAt,
                }
              : updated
          );
        }
        setSaveStatus("Saved");
        return;
      }

      const res = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated: DocumentItem = await res.json();
        cacheDocument(updated);
        setDoc((prev) =>
          prev
            ? {
                ...prev,
                isPublic: updated.isPublic,
                shareId: updated.shareId,
                folder: updated.folder,
                tags: updated.tags,
                updatedAt: updated.updatedAt,
              }
            : updated
        );
        setSaveStatus("Saved");
      }
    }, 400);
  };

  const updateZoom = (next: number) => {
    const clamped = Math.min(160, Math.max(70, next));
    setZoom(clamped);
    document.documentElement.style.setProperty("--zoom-val", String(clamped));
    localStorage.setItem(ZOOM_KEY, String(clamped));
  };

  const detectedCodeLang = useMemo(() => {
    if (!doc || doc.type !== "CODE") return "javascript";
    return codeLangOverride || detectCodeLanguage(doc.content, doc.title, doc.description);
  }, [codeLangOverride, doc]);

  const renderedHtml = useMemo(() => {
    if (!doc) return "";
    if (doc.type === "MARKDOWN") return renderMarkdown(doc.content || "");
    if (doc.type === "CODE") {
      return renderMarkdown(`\`\`\`${detectedCodeLang}\n${doc.content || ""}\n\`\`\``);
    }
    if (doc.type === "RICHTEXT") return doc.content || "<p>Empty document</p>";
    return "";
  }, [detectedCodeLang, doc]);

  const headings = useMemo(
    () => extractHeadingsFromHtml(renderedHtml),
    [renderedHtml]
  );

  const stats = useMemo(
    () => getDocumentStats(doc?.content || ""),
    [doc?.content]
  );

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const buttons = el.querySelectorAll<HTMLButtonElement>(".copy-code-btn");
    const handlers: Array<[HTMLButtonElement, () => void]> = [];
    buttons.forEach((btn) => {
      const fn = () => {
        const code =
          btn.closest(".code-box")?.querySelector("code")?.textContent || "";
        navigator.clipboard.writeText(code);
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1500);
      };
      btn.addEventListener("click", fn);
      handlers.push([btn, fn]);
    });
    return () => {
      handlers.forEach(([btn, fn]) => btn.removeEventListener("click", fn));
    };
  }, [renderedHtml, mode]);

  const handleSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingSplit(true);
    splitterRef.current?.setPointerCapture(e.pointerId);
    document.body.style.cursor = "col-resize";
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit || !wsBodyRef.current) return;
    const rect = wsBodyRef.current.getBoundingClientRect();
    const pct = Math.min(82, Math.max(18, ((e.clientX - rect.left) / rect.width) * 100));
    setSplitPct(pct);
    localStorage.setItem(SPLIT_KEY, pct.toFixed(1));
  };

  const stopSplitDrag = () => {
    if (!isDraggingSplit) return;
    setIsDraggingSplit(false);
    document.body.style.cursor = "";
  };

  const handleOpenInNewTab = () => {
    if (!doc) return;
    if (doc.type === "CANVAS" || doc.type === "PAGE") {
      window.open(
        doc.isPublic && doc.shareId ? `/share/${doc.shareId}` : `/doc/${doc.id}?focus=1`,
        "_blank"
      );
      return;
    }
    if (doc.type === "HTML") {
      const blob = new Blob([doc.content || ""], { type: "text/html" });
      window.open(URL.createObjectURL(blob), "_blank");
      return;
    }
    if (doc.type === "IMAGE" && doc.mediaUrl) {
      window.open(doc.mediaUrl, "_blank");
      return;
    }
    if (doc.type === "PDF" && doc.pdfData) {
      window.open(doc.pdfData, "_blank");
      return;
    }
    if (doc.isPublic && doc.shareId) {
      window.open(`/share/${doc.shareId}`, "_blank");
      return;
    }
    const htmlBody =
      doc.type === "MARKDOWN" || doc.type === "SLIDE"
        ? renderMarkdown(doc.content || "")
        : doc.type === "SHEET"
        ? `<table border="1" cellspacing="0" cellpadding="8">${parseSheetData(doc.content)
            .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
            .join("")}</table>`
        : doc.content || "";
    const fullHtml = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${doc.title}</title><style>body{font-family:system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 20px;line-height:1.7;color:#15171c;}pre{background:#0f131a;color:#eee;padding:16px;border-radius:10px;overflow:auto;}table{border-collapse:collapse;width:100%;}th,td{border:1px solid #ddd;padding:8px 12px;text-align:left;}</style></head><body>${htmlBody}</body></html>`;
    const blob = new Blob([fullHtml], { type: "text/html" });
    window.open(URL.createObjectURL(blob), "_blank");
  };

  const handleToggleShare = async () => {
    if (!doc) return;
    if (isGuestDoc || !isSignedIn) {
      showToast("Sign up to enable public cloud share links");
      return;
    }
    setTogglingShare(true);
    try {
      const nextPublic = !doc.isPublic;
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      if (res.ok) {
        const updated: DocumentItem = await res.json();
        cacheDocument(updated);
        setDoc(updated);
        showToast(nextPublic ? "Public link enabled" : "Public link disabled");
      } else {
        showToast("Failed to update share status");
      }
    } finally {
      setTogglingShare(false);
    }
  };

  const handleCopyShareUrl = () => {
    if (!doc?.shareId) return;
    const url = `${window.location.origin}/share/${doc.shareId}`;
    navigator.clipboard.writeText(url);
    showToast("Share URL copied");
  };

  const triggerDownload = (data: string, filename: string, mime: string) => {
    const blob = new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 800);
  };

  const handleExport = (codeFormat?: "original" | "html" | "txt") => {
    if (!doc) return;
    const base = (doc.title || "document").replace(/[\\/:*?"<>|]/g, "-");
    if (doc.type === "CODE") {
      if (!codeFormat) {
        setCodeExportOpen((v) => !v);
        return;
      }
      setCodeExportOpen(false);
      if (codeFormat === "html") {
        const html = exportCodeAsHtml(doc.title || "Code", doc.content || "", detectedCodeLang);
        triggerDownload(html, `${base}.html`, "text/html");
        showToast("Exported interactive code webpage");
      } else if (codeFormat === "txt") {
        triggerDownload(doc.content || "", `${base}.txt`, "text/plain");
        showToast(`Exported ${base}.txt`);
      } else {
        const ext = getExtensionForLang(detectedCodeLang);
        const filename = base.toLowerCase().endsWith(`.${ext}`) ? base : `${base}.${ext}`;
        triggerDownload(doc.content || "", filename, "text/plain");
        showToast(`Exported ${filename}`);
      }
      return;
    }
    if (doc.type === "PDF") {
      if (doc.pdfData) {
        const a = document.createElement("a");
        a.href = doc.pdfData;
        a.download = `${base}.pdf`;
        a.click();
      } else {
        window.print();
        showToast("Choose 'Save as PDF' in the print dialog");
      }
      return;
    }
    if (doc.type === "IMAGE" && doc.mediaUrl) {
      const a = document.createElement("a");
      a.href = doc.mediaUrl;
      a.download = base;
      a.target = "_blank";
      a.click();
      return;
    }
    if (doc.type === "SHEET") {
      const csv = parseSheetData(doc.content)
        .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
        .join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 800);
      showToast("Exported CSV");
      return;
    }
    if (doc.type === "PAGE") {
      const html = exportNotionPageAsHtml(doc.title || "Notion Page", doc.content || "[]");
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 800);
      showToast("Exported interactive webpage");
      return;
    }
    if (doc.type === "CANVAS") {
      const html = exportCanvasAsHtml(doc.title || "Canvas", doc.content || "{}");
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 800);
      showToast("Exported interactive canvas webpage");
      return;
    }
    const ext = doc.type === "MARKDOWN" || doc.type === "SLIDE" ? "md" : "html";
    const mime = ext === "md" ? "text/markdown" : "text/html";
    const data =
      doc.type === "RICHTEXT"
        ? `<!doctype html><html><body>${doc.content}</body></html>`
        : doc.content;
    const blob = new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${base}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 800);
    showToast("Exported");
  };

  const handlePdfUpload = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !doc) return;
    setUploadingPdf(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const pdfData = String(reader.result || "");
        const updated = { ...doc, pdfData };
        setDoc(updated);
        cacheDocument(updated);
        scheduleSave({ pdfData });
        showToast("PDF attached");
      } finally {
        setUploadingPdf(false);
      }
    };
    reader.onerror = () => {
      setUploadingPdf(false);
      showToast("Failed to read PDF file");
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !doc) return;
    setUploadingImg(true);
    try {
      const { url, provider } = await uploadImageWithImageKit(file);
      if (doc.type === "IMAGE") {
        const updated = { ...doc, mediaUrl: url };
        setDoc(updated);
        cacheDocument(updated);
        scheduleSave({ mediaUrl: url });
        showToast(
          provider === "imagekit" ? "Uploaded to ImageKit" : "Image attached locally"
        );
      } else if (doc.type === "RICHTEXT") {
        const next = `${doc.content || ""}<p><img src="${url}" alt="${file.name}" /></p>`;
        const updated = { ...doc, content: next };
        setDoc(updated);
        cacheDocument(updated);
        scheduleSave({ content: next });
        showToast("Image inserted");
      } else {
        const next = `${doc.content || ""}\n\n![${file.name}](${url})\n`;
        const updated = { ...doc, content: next };
        setDoc(updated);
        cacheDocument(updated);
        scheduleSave({ content: next });
        showToast("Image inserted");
      }
    } finally {
      setUploadingImg(false);
    }
  };

  const handleDelete = async () => {
    if (!doc) return;
    setDeleting(true);
    try {
      if (isGuestDoc || !isSignedIn) {
        deleteGuestDoc(doc.id);
        removeCachedDocument(doc.id);
        router.push("/");
        return;
      }
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      if (res.ok) {
        removeCachedDocument(doc.id);
        router.push("/");
      } else {
        showToast("Failed to delete document");
      }
    } finally {
      setDeleting(false);
    }
  };

  const rawAiNotes = doc?.aiNotes;
  const savedAiNotes = useMemo<SavedAiNote[]>(() => {
    if (!rawAiNotes) return [];
    try {
      const parsed = JSON.parse(rawAiNotes);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawAiNotes]);

  const saveAiNotesImmediately = async (next: SavedAiNote[]) => {
    if (!doc) return;
    const serialized = JSON.stringify(next);
    const updated = { ...doc, aiNotes: serialized };
    setDoc(updated);
    cacheDocument(updated);

    if (isGuestDoc || !isSignedIn) {
      updateGuestDoc(documentId, { aiNotes: serialized });
      return;
    }

    setSaveStatus("Saving…");
    try {
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiNotes: serialized }),
      });
      if (res.ok) {
        const savedDoc: DocumentItem = await res.json();
        cacheDocument(savedDoc);
        setSaveStatus("Saved");
      } else {
        const errData = await res.json().catch(() => ({}));
        setAiError(
          errData?.error || `Failed to save AI note to database (${res.status}).`
        );
      }
    } catch {
      setAiError("Failed to save AI note to database.");
    }
  };

  const canApplyToContent =
    doc?.type === "MARKDOWN" ||
    doc?.type === "HTML" ||
    doc?.type === "RICHTEXT" ||
    doc?.type === "PAGE" ||
    doc?.type === "SLIDE" ||
    doc?.type === "SHEET";

  const applyAiOutputToDocument = (text: string, replace = false) => {
    if (!doc || !text.trim()) return;
    let nextContent = doc.content || "";

    if (doc.type === "HTML") {
      const htmlSnippet = `<section class="paperstack-ai-note">\n${renderMarkdown(
        text
      )}\n</section>`;
      if (replace) {
        nextContent = `<!doctype html><html><body>\n${htmlSnippet}\n</body></html>`;
      } else if (/<\/body>/i.test(nextContent)) {
        nextContent = nextContent.replace(/<\/body>/i, `\n${htmlSnippet}\n</body>`);
      } else {
        nextContent = `${nextContent}\n${htmlSnippet}`;
      }
    } else if (doc.type === "RICHTEXT") {
      const htmlSnippet = renderMarkdown(text);
      nextContent = replace ? htmlSnippet : `${nextContent}${htmlSnippet}`;
    } else if (doc.type === "PAGE") {
      const newBlocks = markdownToPageBlocks(text);
      const existingBlocks = replace ? [] : parsePageBlocks(nextContent);
      nextContent = JSON.stringify([...existingBlocks, ...newBlocks]);
    } else if (doc.type === "SLIDE") {
      nextContent = replace
        ? text
        : nextContent.trim()
        ? `${nextContent.trim()}\n\n---\n\n${text}`
        : text;
    } else if (doc.type === "SHEET") {
      const newRows = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => [l.replace(/^[-*]\s+/, "")]);
      const existingRows = replace ? [] : parseSheetData(nextContent);
      nextContent = JSON.stringify([...existingRows, ...newRows]);
    } else if (doc.type === "MARKDOWN") {
      nextContent = replace
        ? text
        : nextContent.trim()
        ? `${nextContent.trim()}\n\n${text}`
        : text;
    } else {
      showToast("Saved to Document Highlights & Notes");
      return;
    }

    const updated = { ...doc, content: nextContent };
    setDoc(updated);
    cacheDocument(updated);
    scheduleSave({ content: nextContent });
    showToast(replace ? "Replaced note content" : "Appended AI output to note");
  };

  const handleSaveAiResponse = (
    kind: SavedAiNote["kind"],
    content: string,
    prompt?: string,
    silent = false
  ) => {
    if (!content.trim()) return;
    const entry: SavedAiNote = {
      id: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      prompt: prompt?.trim() || undefined,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };
    void saveAiNotesImmediately([entry, ...savedAiNotes]);
    if (!silent) showToast("Saved to document highlights & notes");
  };

  const handleDeleteSavedAiNote = (noteId: string) => {
    void saveAiNotesImmediately(savedAiNotes.filter((n) => n.id !== noteId));
    showToast("Removed saved note");
  };

  const runAiAssistant = async (
    action: "highlights" | "structure" | "continue",
    customPrompt?: string
  ) => {
    if (!doc) return;
    if (!isSignedIn) {
      setAiError("Please sign in to use Gemini AI features.");
      return;
    }
    setAiTab("generate");
    setAiAction(action);
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          title: doc.title,
          content: doc.content,
          prompt: customPrompt || aiPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "AI request failed");
      } else {
        const resultText = data.result || "";
        setAiOutput(resultText);
        if (resultText.trim()) {
          handleSaveAiResponse(
            action,
            resultText,
            action === "continue" ? customPrompt || aiPrompt : undefined,
            true
          );
        }
      }
    } catch {
      setAiError("Failed to connect to AI service");
    } finally {
      setAiLoading(false);
    }
  };

  if (loading || !doc) {
    return (
      <div className="fixed inset-0 bg-[var(--bg)] flex flex-col z-40">
        <div className="h-[60px] bg-[var(--panel)] border-b border-[var(--line)] px-4 flex items-center gap-3 animate-pulse">
          <div className="w-9 h-9 rounded-xl bg-[var(--panel2)]" />
          <div className="h-5 w-48 rounded bg-[var(--panel2)]" />
          <div className="ml-auto h-8 w-36 rounded-lg bg-[var(--panel2)]" />
        </div>
        <div className="flex-1 p-6 md:p-10">
          <div className="max-w-[840px] mx-auto h-[70vh] rounded-[18px] bg-[var(--panel)] border border-[var(--line)] p-8 space-y-4 animate-pulse">
            <div className="h-8 w-2/3 rounded bg-[var(--panel2)]" />
            <div className="h-4 w-full rounded bg-[var(--panel2)]" />
            <div className="h-4 w-5/6 rounded bg-[var(--panel2)]" />
            <div className="h-4 w-4/6 rounded bg-[var(--panel2)]" />
          </div>
        </div>
      </div>
    );
  }

  const sheetMaxW =
    focusMode || widthMode === "full"
      ? "max-w-full"
      : widthMode === "wide"
      ? "max-w-[1160px]"
      : "max-w-[840px]";

  const isFullCanvasType =
    doc.type === "HTML" ||
    doc.type === "PDF" ||
    doc.type === "IMAGE" ||
    doc.type === "CANVAS";

  return (
    <div className="fixed inset-0 bg-[var(--bg)] flex flex-col z-40">
      {/* Global Top Progress Bar during navigation / deleting */}
      {(goingBack || deleting || uploadingPdf || uploadingImg) && (
        <div className="fixed top-0 left-0 right-0 h-[3px] z-[100] overflow-hidden bg-[var(--accent-light)] pointer-events-none">
          <div className="h-full w-1/3 bg-[var(--accent)] animate-[ps-progress_1.05s_ease-in-out_infinite]" />
        </div>
      )}

      {/* Top Workspace Navigation (hidden in Focus Mode) */}
      {!focusMode && (
        <header className="no-print h-[58px] flex items-center gap-2 px-3 md:px-4 bg-[var(--panel)] border-b border-[var(--line)] shrink-0">
          <button
            disabled={goingBack}
            onClick={() => {
              if (goingBack) return;
              setGoingBack(true);
              router.push("/");
            }}
            title="Back to Library"
            className="w-9 h-9 rounded-xl border border-[var(--line)] grid place-items-center hover:bg-[var(--panel2)] shrink-0 disabled:opacity-60"
          >
            {goingBack ? (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
          </button>

          <input
            value={doc.title}
            onChange={(e) => {
              const title = e.target.value;
              const updated = { ...doc, title };
              setDoc(updated);
              cacheDocument(updated);
              scheduleSave({ title });
            }}
            placeholder="Untitled Document"
            className="flex-1 min-w-[80px] bg-transparent outline-none text-sm md:text-base font-bold tracking-tight truncate"
          />

          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--muted)] px-2 py-1 rounded-md bg-[var(--panel2)] shrink-0">
            {saveStatus === "Saving…" && <Loader2 className="w-3 h-3 animate-spin" />}
            {saveStatus}
          </span>

          {/* Mode Switcher */}
          <div className="flex gap-0.5 bg-[var(--panel2)] p-1 rounded-[9px] border border-[var(--line)] shrink-0">
            {(["preview", "edit", "split"] as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  if ((doc.type === "PDF" || doc.type === "IMAGE") && m === "edit") {
                    showToast("Upload a replacement or use Preview mode.");
                    setMode("preview");
                    return;
                  }
                  setMode(m);
                }}
                className={`px-2 md:px-3 py-1 rounded-md text-xs font-semibold capitalize transition ${
                  mode === m
                    ? "bg-[var(--panel)] text-[var(--text)] shadow-sm"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Open in New Tab */}
          <button
            onClick={handleOpenInNewTab}
            title="Open in new tab"
            className="hidden sm:grid w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] place-items-center hover:bg-[var(--panel2)] shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
          </button>

          {/* Gemini AI Assistant */}
          <button
            onClick={() => setAiOpen((v) => !v)}
            title="Gemini AI Assistant (Highlights, Structure, Write)"
            className={`inline-flex items-center gap-1.5 px-2.5 md:px-3 py-2 rounded-xl border text-xs font-semibold shrink-0 transition ${
              aiOpen
                ? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
                : "bg-[var(--accent-light)] border-[var(--accent)]/30 text-[var(--accent)] hover:opacity-90"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI</span>
          </button>

          {/* Desktop Organize / Share / Export / Delete */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                onClick={() => setMetaOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                <Folder className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{doc.folder?.name || "Organize"}</span>
              </button>
              {metaOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-4 z-50 grid gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Details, Folder & Tags</span>
                    <button onClick={() => setMetaOpen(false)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid gap-1">
                    <label className="text-[11px] font-bold text-[var(--muted)]">
                      Description
                    </label>
                    <input
                      value={doc.description}
                      onChange={(e) => {
                        const description = e.target.value;
                        const updated = { ...doc, description };
                        setDoc(updated);
                        cacheDocument(updated);
                        scheduleSave({ description });
                      }}
                      placeholder="Short description…"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div className="grid gap-1">
                    <label className="text-[11px] font-bold text-[var(--muted)]">
                      Move to Folder
                    </label>
                    <select
                      value={doc.folderId || ""}
                      onChange={(e) => {
                        const folderId = e.target.value || null;
                        setDoc({ ...doc, folderId });
                        scheduleSave({ folderId });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                    >
                      <option value="">No folder</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-1">
                    <label className="text-[11px] font-bold text-[var(--muted)]">
                      Tags (comma-separated)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder="work, draft"
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                      />
                      <button
                        onClick={() => {
                          const tags = tagsInput
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean);
                          scheduleSave({ tags });
                          setMetaOpen(false);
                          showToast("Tags updated");
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setShareOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                  doc.isPublic
                    ? "bg-[var(--accent-light)] border-[var(--accent)] text-[var(--accent)]"
                    : "bg-[var(--panel)] border-[var(--line)] hover:bg-[var(--panel2)]"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{doc.isPublic ? "Shared" : "Share"}</span>
              </button>
              {shareOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-4 z-50 grid gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Public Read-Only Link</span>
                    <button onClick={() => setShareOpen(false)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {isGuestDoc || !isSignedIn ? (
                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                      Sign up or sign in to publish notes to a public{" "}
                      <code>/share/...</code> URL.
                    </p>
                  ) : (
                    <>
                      <button
                        onClick={handleToggleShare}
                        disabled={togglingShare}
                        className={`w-full py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 ${
                          doc.isPublic
                            ? "bg-[var(--danger)] text-white"
                            : "bg-[var(--accent)] text-[var(--accent-fg)]"
                        }`}
                      >
                        {togglingShare && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>
                          {togglingShare
                            ? "Updating…"
                            : doc.isPublic
                            ? "Disable Public Link"
                            : "Enable Public Link"}
                        </span>
                      </button>
                      {doc.isPublic && doc.shareId && (
                        <div className="flex items-center gap-1.5">
                          <input
                            readOnly
                            value={`${
                              typeof window !== "undefined" ? window.location.origin : ""
                            }/share/${doc.shareId}`}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-mono outline-none"
                          />
                          <button
                            onClick={handleCopyShareUrl}
                            className="p-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--panel2)]"
                            title="Copy link"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setCopyOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
              {copyOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-1.5 z-50 grid gap-0.5">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(doc.content || "");
                      setCopyOpen(false);
                      showToast("Copied Source");
                    }}
                    className="px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-[var(--panel2)]"
                  >
                    ◇ Copy Source
                  </button>
                  <button
                    onClick={() => {
                      const html =
                        doc.type === "MARKDOWN" || doc.type === "SLIDE"
                          ? renderMarkdown(doc.content || "")
                          : doc.content || "";
                      navigator.clipboard.writeText(html);
                      setCopyOpen(false);
                      showToast("Copied HTML");
                    }}
                    className="px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-[var(--panel2)]"
                  >
                    ⟨⟩ Copy HTML
                  </button>
                </div>
              )}
            </div>

            {doc.type === "PDF" && (
              <button
                onClick={() => pdfInputRef.current?.click()}
                disabled={uploadingPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel2)] disabled:opacity-60"
              >
                {uploadingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploadingPdf ? "Uploading…" : "Upload PDF"}</span>
              </button>
            )}

            {doc.type === "IMAGE" && (
              <button
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Replace Image</span>
              </button>
            )}

            <div className="relative">
              <button
                onClick={() => handleExport()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
              {codeExportOpen && doc.type === "CODE" && (
                <div className="absolute right-0 mt-2 w-56 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-1.5 z-50 grid gap-0.5 text-xs">
                  <button
                    onClick={() => handleExport("original")}
                    className="px-3 py-2 rounded-lg text-left font-semibold hover:bg-[var(--panel2)]"
                  >
                    Original (.{getExtensionForLang(detectedCodeLang)})
                  </button>
                  <button
                    onClick={() => handleExport("html")}
                    className="px-3 py-2 rounded-lg text-left font-semibold hover:bg-[var(--panel2)]"
                  >
                    Interactive Webpage (.html)
                  </button>
                  <button
                    onClick={() => handleExport("txt")}
                    className="px-3 py-2 rounded-lg text-left font-semibold hover:bg-[var(--panel2)]"
                  >
                    Plain Text (.txt)
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => setDeleteOpen(true)}
              title="Delete document"
              className="w-9 h-9 rounded-xl border border-[var(--line)] grid place-items-center hover:bg-[var(--panel2)] hover:text-[var(--danger)]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Compact More Menu */}
          <div className="relative md:hidden shrink-0">
            <button
              onClick={() => setMobileMoreOpen((v) => !v)}
              className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] grid place-items-center hover:bg-[var(--panel2)]"
              aria-label="More actions"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {mobileMoreOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-1.5 z-50 grid gap-0.5 text-xs">
                <button
                  onClick={() => {
                    setMobileMoreOpen(false);
                    handleOpenInNewTab();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg font-semibold hover:bg-[var(--panel2)] text-left"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in new tab</span>
                </button>
                <button
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setMetaOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg font-semibold hover:bg-[var(--panel2)] text-left"
                >
                  <Folder className="w-3.5 h-3.5" />
                  <span>Move / Tags</span>
                </button>
                <button
                  onClick={() => {
                    setMobileMoreOpen(false);
                    handleExport();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg font-semibold hover:bg-[var(--panel2)] text-left"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
                <button
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg font-semibold text-[var(--danger)] hover:bg-[var(--panel2)] text-left"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Workspace Body */}
      <div
        ref={wsBodyRef}
        className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden relative"
      >
        {/* Editor Pane */}
        {!focusMode && (mode === "edit" || mode === "split") && (
          <section
            style={
              mode === "split"
                ? ({ "--split-desktop": `${splitPct}%` } as React.CSSProperties)
                : undefined
            }
            className={`flex flex-col min-w-0 min-h-0 ${
              mode === "edit"
                ? "flex-1"
                : "h-1/2 md:h-auto w-full md:w-[var(--split-desktop)] shrink-0"
            }`}
          >
            <div className="no-print h-[42px] shrink-0 flex items-center justify-between px-4 border-b border-[var(--line)] bg-[var(--panel)] text-[11px] font-bold text-[var(--muted)]">
              <span>
                {doc.type === "RICHTEXT"
                  ? "DOCS EDITOR"
                  : doc.type === "SHEET"
                  ? "SHEET EDITOR"
                  : doc.type === "PAGE"
                  ? "BLOCK PAGE EDITOR"
                  : doc.type === "CANVAS"
                  ? detectCanvasEngine(doc.content) === "miro"
                    ? "MIRO BOARD"
                    : detectCanvasEngine(doc.content) === "excalidraw"
                    ? "EXCALIDRAW CANVAS"
                    : "TLDRAW CANVAS"
                  : doc.type === "SLIDE"
                  ? "SLIDES MARKDOWN (--- BETWEEN SLIDES)"
                  : doc.type === "CODE"
                  ? "CODE IDE (100+ LANGUAGES)"
                  : "CODEMIRROR EDITOR"}
              </span>
              <div className="flex items-center gap-2">
                {mode === "split" &&
                  (doc.type === "MARKDOWN" || doc.type === "HTML" || doc.type === "SLIDE") && (
                    <button
                      type="button"
                      onClick={() => setSyncScroll((v) => !v)}
                      title="Synchronize editor & preview scrolling"
                      className={`px-2 py-1 rounded-md border text-[10px] font-semibold transition ${
                        syncScroll
                          ? "bg-[var(--accent-light)] border-[var(--accent)]/40 text-[var(--accent)]"
                          : "bg-[var(--panel2)] border-[var(--line)] hover:text-[var(--text)]"
                      }`}
                    >
                      Sync Scroll {syncScroll ? "ON" : "OFF"}
                    </button>
                  )}
                {(doc.type === "MARKDOWN" ||
                  doc.type === "RICHTEXT" ||
                  doc.type === "SLIDE") && (
                  <button
                    onClick={() => imageInputRef.current?.click()}
                    disabled={uploadingImg}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] hover:text-[var(--text)]"
                  >
                    {uploadingImg ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <ImageIcon className="w-3 h-3" />
                    )}
                    <span>Insert Image</span>
                  </button>
                )}
                <span>{doc.type}</span>
              </div>
            </div>

            {doc.type === "RICHTEXT" ? (
              <RichTextEditor
                content={doc.content}
                onChange={(html) => {
                  const updated = { ...doc, content: html };
                  setDoc(updated);
                  cacheDocument(updated);
                  scheduleSave({ content: html });
                }}
              />
            ) : doc.type === "PAGE" ? (
              <div className="flex-1 p-4 md:p-6 overflow-y-auto subtle-scrollbar">
                <NotionPageEditor
                  value={doc.content}
                  onChange={(json) => {
                    const updated = { ...doc, content: json };
                    setDoc(updated);
                    cacheDocument(updated);
                    scheduleSave({ content: json });
                  }}
                />
              </div>
            ) : doc.type === "CANVAS" ? (
              <div className="flex-1 flex flex-col min-h-0">
                <CanvasEditor
                  value={doc.content}
                  onChange={(json) => {
                    const updated = { ...doc, content: json };
                    setDoc(updated);
                    cacheDocument(updated);
                    scheduleSave({ content: json });
                  }}
                />
              </div>
            ) : doc.type === "SHEET" ? (
              <div className="flex-1 p-3 md:p-4 overflow-hidden flex flex-col">
                <SheetEditor
                  value={doc.content}
                  onChange={(json) => {
                    const updated = { ...doc, content: json };
                    setDoc(updated);
                    cacheDocument(updated);
                    scheduleSave({ content: json });
                  }}
                />
              </div>
            ) : (
              <CodeEditor
                editorRef={codeEditorRef}
                value={doc.content}
                language={
                  doc.type === "HTML"
                    ? "html"
                    : doc.type === "CODE"
                    ? detectedCodeLang
                    : "markdown"
                }
                onLanguageChange={(nextLang) => {
                  if (doc.type === "CODE") {
                    setCodeLangOverride(nextLang);
                    localStorage.setItem(`paperstack-code-lang-${documentId}`, nextLang);
                    // Also persist in description so it survives across devices/sessions
                    const nextDesc = `Imported ${nextLang} file`;
                    const updated = { ...doc, description: nextDesc };
                    setDoc(updated);
                    cacheDocument(updated);
                    scheduleSave({ description: nextDesc });
                  }
                }}
                onScrollRatio={(ratio) => {
                  if (!syncScroll || mode !== "split") return;
                  if (syncingScrollRef.current === "preview") return;
                  const pv = previewRef.current;
                  if (!pv) return;
                  const max = pv.scrollHeight - pv.clientHeight;
                  if (max <= 0) return;
                  syncingScrollRef.current = "editor";
                  pv.scrollTop = ratio * max;
                  setTimeout(() => {
                    if (syncingScrollRef.current === "editor") {
                      syncingScrollRef.current = null;
                    }
                  }, 50);
                }}
                onChange={(val) => {
                  const updated = { ...doc, content: val };
                  setDoc(updated);
                  cacheDocument(updated);
                  scheduleSave({ content: val });
                }}
              />
            )}

            <div className="no-print h-[28px] shrink-0 border-t border-[var(--line)] px-3.5 flex items-center justify-between text-[11px] text-[var(--muted)] bg-[var(--panel)]">
              <div className="flex items-center gap-2.5">
                <span>{doc.type}</span>
                <span className="px-2 py-0.5 rounded bg-[var(--panel2)] font-semibold">
                  {stats.words.toLocaleString()} words •{" "}
                  {stats.chars.toLocaleString()} chars
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                {doc.tags.map((t) => (
                  <span key={t.tag.id} className="inline-flex items-center gap-0.5">
                    <Hash className="w-2.5 h-2.5" />
                    {t.tag.name}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Draggable Splitter (Desktop) */}
        {!focusMode && mode === "split" && (
          <div
            ref={splitterRef}
            onPointerDown={handleSplitPointerDown}
            onPointerMove={handleSplitPointerMove}
            onPointerUp={stopSplitDrag}
            onPointerCancel={stopSplitDrag}
            title="Drag to resize split view"
            className="no-print group/splitter hidden md:flex relative w-px shrink-0 bg-[var(--line)] cursor-col-resize items-center justify-center z-10"
          >
            <div className="absolute inset-y-0 -left-1 -right-1 flex items-center justify-center">
              <div
                className={`w-[2px] h-full transition-colors duration-150 ${
                  isDraggingSplit
                    ? "bg-[var(--accent)]"
                    : "bg-transparent group-hover/splitter:bg-[var(--accent)]/80"
                }`}
              />
            </div>
          </div>
        )}

        {/* Preview Pane */}
        {(focusMode || mode === "preview" || mode === "split") && (
          <section
            className={`flex-1 flex flex-col min-w-0 min-h-0 bg-[var(--bg)] relative ${
              !focusMode && mode === "split"
                ? "border-t md:border-t-0 border-[var(--line)]"
                : ""
            }`}
          >
            {!focusMode && (
              <div className="no-print h-[42px] shrink-0 flex items-center justify-between px-3 md:px-4 border-b border-[var(--line)] bg-[var(--panel)] text-[11px] font-bold text-[var(--muted)] gap-2">
                <div className="flex items-center gap-2">
                  <span>PREVIEW</span>
                  <span className="hidden sm:inline px-2 py-0.5 rounded bg-[var(--panel2)] font-semibold">
                    ⚡ {stats.readTime} min read
                  </span>
                  {(doc.type === "MARKDOWN" || doc.type === "RICHTEXT") && (
                    <button
                      onClick={() => setTocOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition ${
                        tocOpen
                          ? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
                          : "bg-[var(--panel2)] border-[var(--line)] text-[var(--muted)]"
                      }`}
                    >
                      <List className="w-3 h-3" />
                      <span>Outline</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Width Selector */}
                  <div className="hidden sm:flex gap-0.5 bg-[var(--panel2)] p-0.5 rounded-lg border border-[var(--line)]">
                    {(
                      [
                        { id: "standard", label: "Doc" },
                        { id: "wide", label: "Wide" },
                        { id: "full", label: "Full" },
                      ] as { id: WidthMode; label: string }[]
                    ).map((w) => (
                      <button
                        key={w.id}
                        onClick={() => setWidthMode(w.id)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          widthMode === w.id
                            ? "bg-[var(--panel)] text-[var(--text)]"
                            : "text-[var(--muted)]"
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>

                  {/* Zoom Slider */}
                  {!isFullCanvasType && (
                    <div className="flex items-center gap-1 bg-[var(--panel2)] px-2 py-0.5 rounded-lg border border-[var(--line)]">
                      <button
                        onClick={() => updateZoom(zoom - 10)}
                        className="w-5 h-5 grid place-items-center rounded hover:bg-[var(--panel)]"
                      >
                        −
                      </button>
                      <input
                        type="range"
                        min={70}
                        max={160}
                        step={5}
                        value={zoom}
                        onChange={(e) => updateZoom(parseInt(e.target.value, 10))}
                        className="w-12 md:w-16 accent-[var(--accent)]"
                      />
                      <button
                        onClick={() => updateZoom(zoom + 10)}
                        className="w-5 h-5 grid place-items-center rounded hover:bg-[var(--panel)]"
                      >
                        ＋
                      </button>
                      <span className="min-w-[32px] text-right text-[var(--text)]">
                        {zoom}%
                      </span>
                    </div>
                  )}

                  {/* Focus Preview Toggle */}
                  <button
                    onClick={() => setFocusMode(true)}
                    title="Focus preview (fullscreen)"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-[var(--text)] hover:border-[var(--accent)]"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Focus</span>
                  </button>
                </div>
              </div>
            )}

            {/* Outline Drawer */}
            {tocOpen && !focusMode && (
              <div className="no-print absolute top-12 right-4 w-72 max-w-[calc(100%-2rem)] max-h-[calc(100%-60px)] bg-[var(--panel)] border border-[var(--line)] rounded-2xl shadow-2xl p-4 z-30 overflow-y-auto">
                <div className="flex items-center justify-between text-xs font-extrabold mb-3">
                  <span>DOCUMENT OUTLINE</span>
                  <button onClick={() => setTocOpen(false)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {headings.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">
                    No headings in this document
                  </p>
                ) : (
                  <ul className="grid gap-1">
                    {headings.map((h, idx) => (
                      <li key={`${h.id}-${idx}`}>
                        <button
                          onClick={() => {
                            const target = previewRef.current?.querySelector(
                              `#${CSS.escape(h.id)}`
                            );
                            target?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                            setTocOpen(false);
                          }}
                          className={`w-full text-left text-xs py-1 px-2 rounded-md truncate hover:bg-[var(--panel2)] hover:text-[var(--accent)] ${
                            h.level === 1
                              ? "font-bold text-[var(--text)]"
                              : h.level === 2
                              ? "pl-4 text-[var(--muted)]"
                              : "pl-6 text-[11px] text-[var(--muted)]"
                          }`}
                        >
                          {h.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Preview Viewport */}
            <div
              ref={previewRef}
              onScroll={() => {
                if (!syncScroll || mode !== "split") return;
                if (syncingScrollRef.current === "editor") return;
                const pv = previewRef.current;
                const scroller = codeEditorRef.current?.view?.scrollDOM;
                if (!pv || !scroller) return;
                const pvMax = pv.scrollHeight - pv.clientHeight;
                const edMax = scroller.scrollHeight - scroller.clientHeight;
                if (pvMax <= 0 || edMax <= 0) return;
                syncingScrollRef.current = "preview";
                scroller.scrollTop = (pv.scrollTop / pvMax) * edMax;
                setTimeout(() => {
                  if (syncingScrollRef.current === "preview") {
                    syncingScrollRef.current = null;
                  }
                }, 50);
              }}
              className={`flex-1 flex flex-col overflow-y-auto subtle-scrollbar ${
                isFullCanvasType
                  ? focusMode
                    ? "p-0"
                    : "p-2 sm:p-4 md:p-6"
                  : "p-4 md:p-8 pb-20"
              }`}
            >
              <div
                className={`w-full mx-auto transition-all ${
                  isFullCanvasType ? "flex-1 flex flex-col h-full" : ""
                } ${sheetMaxW}`}
              >
                {doc.type === "HTML" ? (
                  <div
                    className={`w-full flex-1 bg-white overflow-hidden ${
                      focusMode
                        ? "h-full"
                        : "min-h-[480px] rounded-[16px] border border-[var(--line)] shadow-[var(--shadow)]"
                    }`}
                  >
                    <iframe
                      title={doc.title}
                      sandbox="allow-scripts allow-forms allow-modals allow-popups"
                      srcDoc={doc.content || ""}
                      className="w-full h-full border-0 bg-white block"
                    />
                  </div>
                ) : doc.type === "PDF" ? (
                  pdfBlobUrl ? (
                    <div
                      className={`w-full flex-1 flex flex-col bg-[#525659] overflow-hidden ${
                        focusMode
                          ? "h-full"
                          : "min-h-[520px] rounded-[16px] border border-[var(--line)] shadow-[var(--shadow)]"
                      }`}
                    >
                      <object
                        data={pdfBlobUrl}
                        type="application/pdf"
                        className="w-full flex-1 min-h-[480px] block"
                      >
                        <iframe
                          title="PDF preview"
                          src={pdfBlobUrl}
                          className="w-full h-full min-h-[480px] border-0 block"
                        />
                      </object>
                      <div className="px-3 py-1.5 bg-[var(--panel)] border-t border-[var(--line)] flex items-center justify-between text-[11px] text-[var(--muted)]">
                        <span>PDF Viewer</span>
                        <a
                          href={pdfBlobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--accent)] font-semibold hover:underline"
                        >
                          Open in new tab
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[var(--panel)] border border-dashed border-[var(--line-strong)] rounded-[18px] p-10 text-center text-[var(--muted)] shadow-[var(--shadow)] m-auto max-w-md">
                      <EmptyPdfIllustration />
                      <h3 className="text-lg font-bold text-[var(--text)] mb-2">
                        PDF Document
                      </h3>
                      <p className="text-sm mb-4">
                        No PDF file is currently attached. Click{" "}
                        <strong>Upload PDF</strong> to attach one.
                      </p>
                      <button
                        onClick={() => pdfInputRef.current?.click()}
                        disabled={uploadingPdf}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shadow-md shadow-[#5b5ce2]/25 disabled:opacity-60"
                      >
                        {uploadingPdf ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{uploadingPdf ? "Uploading…" : "Upload PDF"}</span>
                      </button>
                    </div>
                  )
                ) : doc.type === "CANVAS" ? (
                  <div
                    className={`w-full flex-1 overflow-hidden ${
                      focusMode
                        ? "h-full"
                        : "min-h-[520px] rounded-[16px] border border-[var(--line)] shadow-[var(--shadow)]"
                    }`}
                  >
                    <CanvasEditor
                      value={doc.content}
                      readOnly={mode === "split"}
                      onChange={(json) => {
                        const updated = { ...doc, content: json };
                        setDoc(updated);
                        cacheDocument(updated);
                        scheduleSave({ content: json });
                      }}
                    />
                  </div>
                ) : doc.type === "IMAGE" ? (
                  <div
                    className={`flex-1 flex flex-col items-center justify-center bg-[var(--panel)] overflow-hidden ${
                      focusMode
                        ? "h-full"
                        : "min-h-[480px] rounded-[18px] border border-[var(--line)] shadow-[var(--shadow)] p-3"
                    }`}
                  >
                    {doc.mediaUrl ? (
                      <ImageZoomViewer src={doc.mediaUrl} alt={doc.title} />
                    ) : (
                      <div className="text-center py-10">
                        <ImageIcon className="w-10 h-10 text-[var(--accent)] mx-auto mb-2" />
                        <p className="text-sm text-[var(--muted)] mb-4">
                          No image uploaded yet.
                        </p>
                        <button
                          onClick={() => imageInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Image (ImageKit)</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : doc.type === "SHEET" ? (
                  <SheetEditor value={doc.content} readOnly />
                ) : doc.type === "SLIDE" ? (
                  <SlideViewer content={doc.content} />
                ) : doc.type === "PAGE" ? (
                  <NotionPageEditor
                    value={doc.content}
                    onChange={(json) => {
                      const updated = { ...doc, content: json };
                      setDoc(updated);
                      cacheDocument(updated);
                      scheduleSave({ content: json });
                    }}
                  />
                ) : (
                  <article
                    className="prose"
                    dangerouslySetInnerHTML={{ __html: renderedHtml }}
                  />
                )}
              </div>
            </div>

            {/* Floating Exit Focus Pill */}
            {focusMode && (
              <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2">
                <button
                  onClick={handleOpenInNewTab}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--panel)] border border-[var(--line)] text-xs font-semibold shadow-xl hover:bg-[var(--panel2)]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>New Tab</span>
                </button>
                <button
                  onClick={() => setFocusMode(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--text)] text-[var(--bg)] text-xs font-semibold shadow-xl hover:opacity-90"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Focus</span>
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-[420px] bg-[var(--panel)] border border-[var(--line)] rounded-[20px] shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
              <strong className="text-base font-bold">Delete Document</strong>
              <button
                onClick={() => setDeleteOpen(false)}
                className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-sm leading-relaxed">
              Are you sure you want to permanently delete this document? This
              action cannot be undone.
            </div>
            <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-[var(--line)]">
              <button
                onClick={() => setDeleteOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--panel2)]"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--danger)] text-white text-sm font-semibold disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? "Deleting…" : "Delete Document"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(e) => {
          handlePdfUpload(e.target.files);
          e.target.value = "";
        }}
      />

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleImageUpload(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Gemini AI Assistant Drawer */}
      {aiOpen && !focusMode && (
        <div className="fixed inset-x-3 top-[64px] bottom-3 sm:left-auto sm:right-4 sm:top-[68px] sm:bottom-4 sm:w-96 bg-[var(--panel)] border border-[var(--line)] rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--line)] bg-[var(--accent-light)]/50">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
              <Sparkles className="w-4 h-4" />
              <span>GEMINI AI & HIGHLIGHTS</span>
            </div>
            <button
              onClick={() => setAiOpen(false)}
              className="p-1 rounded-lg hover:bg-[var(--panel2)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 pt-2 border-b border-[var(--line)] flex gap-1.5 bg-[var(--panel2)]/40">
            <button
              onClick={() => setAiTab("generate")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg border-b-2 transition ${
                aiTab === "generate"
                  ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--panel)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              AI Assistant
            </button>
            <button
              onClick={() => setAiTab("saved")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg border-b-2 transition ${
                aiTab === "saved"
                  ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--panel)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              Saved Notes ({savedAiNotes.length})
            </button>
          </div>

          {aiTab === "generate" ? (
            !isSignedIn ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center">
                  <Lock className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold">Sign in required for Gemini AI</p>
                <p className="text-xs text-[var(--muted)]">
                  Sign in to generate highlights, structure notes, and save AI insights directly to your documents.
                </p>
                <Link
                  href="/sign-in"
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                >
                  Sign in
                </Link>
              </div>
            ) : (
              <>
                <div className="p-3 border-b border-[var(--line)] grid grid-cols-2 gap-2">
                  <button
                    onClick={() => runAiAssistant("highlights")}
                    disabled={aiLoading}
                    className="px-3 py-2 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-xs font-semibold hover:border-[var(--accent)] text-left"
                  >
                    ✦ Key Highlights
                  </button>
                  <button
                    onClick={() => runAiAssistant("structure")}
                    disabled={aiLoading}
                    className="px-3 py-2 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-xs font-semibold hover:border-[var(--accent)] text-left"
                  >
                    ▤ Structure Note
                  </button>
                </div>

                <div className="p-3 border-b border-[var(--line)] flex gap-1.5">
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") runAiAssistant("continue");
                    }}
                    placeholder="Ask AI to write or expand…"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    onClick={() => runAiAssistant("continue")}
                    disabled={aiLoading}
                    className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-50"
                  >
                    Go
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto subtle-scrollbar p-4 text-xs leading-relaxed">
                  {aiError && (
                    <div className="mb-3 p-3 rounded-xl bg-[var(--danger)]/10 text-[var(--danger)] font-medium">
                      {aiError}
                    </div>
                  )}
                  {aiLoading ? (
                    <div className="flex items-center justify-center gap-2 py-10 text-[var(--muted)]">
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
                      <span>Thinking with Gemini…</span>
                    </div>
                  ) : aiOutput ? (
                    <div className="space-y-3">
                      <div
                        className="prose !p-0 !border-0 !shadow-none !bg-transparent text-xs"
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(aiOutput) }}
                      />
                      <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[var(--line)]">
                        <div className="text-[11px] font-semibold text-emerald-500 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Auto-saved to Saved Notes ({savedAiNotes.length})</span>
                        </div>
                        {canApplyToContent && (
                          <button
                            onClick={() =>
                              applyAiOutputToDocument(
                                aiOutput,
                                aiAction === "structure"
                              )
                            }
                            className="w-full py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                          >
                            {aiAction === "structure"
                              ? "Replace Note with Structured Version"
                              : doc.type === "HTML"
                              ? "Append as HTML Section"
                              : doc.type === "PAGE"
                              ? "Append as Notion Blocks"
                              : doc.type === "SLIDE"
                              ? "Append as New Slide"
                              : "Append to Note"}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[var(--muted)] text-center py-8">
                      Click <strong>Key Highlights</strong> to summarize this note,{" "}
                      <strong>Structure Note</strong> to organize it, or type a prompt
                      above to write with Gemini.
                    </p>
                  )}
                </div>
              </>
            )
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-[var(--line)] space-y-2">
                <textarea
                  value={manualNoteInput}
                  onChange={(e) => setManualNoteInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      (e.metaKey || e.ctrlKey) &&
                      e.key === "Enter" &&
                      manualNoteInput.trim()
                    ) {
                      e.preventDefault();
                      handleSaveAiResponse("note", manualNoteInput);
                      setManualNoteInput("");
                    }
                  }}
                  rows={3}
                  placeholder={"Write a multi-line note or highlight (Markdown supported)…\nExample: **Key point**, - bullet, `code`"}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[var(--muted)]">
                    Markdown supported • Ctrl+Enter to save
                  </span>
                  <button
                    onClick={() => {
                      if (!manualNoteInput.trim()) return;
                      handleSaveAiResponse("note", manualNoteInput);
                      setManualNoteInput("");
                    }}
                    disabled={!manualNoteInput.trim()}
                    className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Note</span>
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto subtle-scrollbar p-3 space-y-2.5">
                {savedAiNotes.length === 0 ? (
                  <p className="text-xs text-[var(--muted)] text-center py-8">
                    No saved highlights or AI notes yet for this document.
                  </p>
                ) : (
                  savedAiNotes.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[var(--panel2)] border border-[var(--line)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--accent-light)] text-[var(--accent)]">
                          {item.kind === "highlights"
                            ? "Highlights"
                            : item.kind === "structure"
                            ? "Structured"
                            : item.kind === "continue"
                            ? "AI Response"
                            : "Note / Highlight"}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(item.content);
                              showToast("Copied to clipboard");
                            }}
                            title="Copy"
                            className="p-1 rounded hover:bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)]"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {canApplyToContent && (
                            <button
                              onClick={() => applyAiOutputToDocument(item.content, false)}
                              title="Append to note"
                              className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--panel)] border border-[var(--line)] hover:border-[var(--accent)]"
                            >
                              Append
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteAiNoteTarget(item)}
                            title="Delete"
                            className="p-1 rounded hover:bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--danger)]"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      {item.prompt && (
                        <p className="text-[11px] text-[var(--muted)] italic">
                          Prompt: {item.prompt}
                        </p>
                      )}
                      <div
                        className="prose !p-0 !border-0 !shadow-none !bg-transparent text-xs"
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(item.content) }}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Saved AI Note / Highlight Confirmation Modal */}
      {deleteAiNoteTarget && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteAiNoteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-[var(--panel)] border border-[var(--line)] rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Delete saved note?</h3>
              <button
                onClick={() => setDeleteAiNoteTarget(null)}
                className="p-1 rounded-lg hover:bg-[var(--panel2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              This will permanently remove this saved{" "}
              <span className="font-semibold text-[var(--text)]">
                {deleteAiNoteTarget.kind === "highlights"
                  ? "Highlights"
                  : deleteAiNoteTarget.kind === "structure"
                  ? "Structured Note"
                  : deleteAiNoteTarget.kind === "continue"
                  ? "AI Response"
                  : "Note / Highlight"}
              </span>{" "}
              from this document.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setDeleteAiNoteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--line)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleDeleteSavedAiNote(deleteAiNoteTarget.id);
                  setDeleteAiNoteTarget(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-[var(--danger)] text-white text-xs font-semibold hover:opacity-90"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2 bg-[var(--text)] text-[var(--bg)] px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
