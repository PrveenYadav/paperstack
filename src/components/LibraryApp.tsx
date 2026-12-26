"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  Search,
  Plus,
  Moon,
  Sun,
  Upload,
  Star,
  Globe,
  Folder,
  Menu,
  FileText,
  FileCode2,
  Type,
  FileSpreadsheet,
  Sparkles,
  CheckCircle2,
  Cloud,
  HardDrive,
  Table2,
  Presentation,
  Image as ImageIcon,
  Settings,
  MoreVertical,
  ExternalLink,
  Copy,
  Trash2,
  Blocks,
  Loader2,
  Pin,
  Columns2,
  Columns3,
  LayoutGrid,
  List as ListIcon,
  ArrowUpDown,
  PenTool,
} from "lucide-react";
import { Sidebar, NavFilter } from "./Sidebar";
import { NewDocModal } from "./NewDocModal";
import { UploadModal } from "./UploadModal";
import { SettingsModal } from "./SettingsModal";
import { CreateFolderModal, DeleteFolderModal, DeleteDocModal } from "./FolderModal";
import { EmptyLibraryIllustration } from "./EmptyIllustration";
import { useTheme } from "./ThemeProvider";
import { DocType, DocumentItem, FolderItem, TagItem } from "@/types/paperstack";
import { renderMarkdown } from "@/lib/markdown";
import { cacheDocument, clientCache, removeCachedDocument } from "@/lib/cache";
import { uploadImageWithImageKit } from "@/lib/imagekit";
import { parseSheetData } from "./SheetEditor";
import { parsePageBlocks } from "./NotionPageEditor";
import { TldrawMiniPreview } from "./TldrawMiniPreview";
import { parseDocxToHtml, parsePptxToSlidesMarkdown } from "@/lib/officeParser";
import { getFolderIconComponent, parseFolderStyle } from "@/lib/folderMeta";
import {
  clearGuestStorage,
  createGuestDoc,
  deleteGuestDoc,
  hasPendingGuestDocs,
  loadGuestDocs,
  loadGuestFolders,
  saveGuestFolders,
  updateGuestDoc,
} from "@/lib/localStore";

type GridMode = "2" | "3" | "4" | "list";
type SortMode = "updated" | "title" | "type";
const PINNED_KEY = "paperstack-pinned-ids";
const GRID_KEY = "paperstack-grid-cols";

const TYPE_META: Record<
  DocType,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  MARKDOWN: { label: "MARKDOWN", Icon: FileText },
  HTML: { label: "HTML", Icon: FileCode2 },
  RICHTEXT: { label: "DOCS", Icon: Type },
  SHEET: { label: "SHEET", Icon: Table2 },
  SLIDE: { label: "SLIDES", Icon: Presentation },
  IMAGE: { label: "IMAGE", Icon: ImageIcon },
  PDF: { label: "PDF", Icon: FileSpreadsheet },
  PAGE: { label: "PAGE", Icon: Blocks },
  CANVAS: { label: "CANVAS", Icon: PenTool },
};

export function LibraryApp() {
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();
  const { theme, toggleTheme } = useTheme();

  const [docs, setDocs] = useState<DocumentItem[]>(() => clientCache.docs ?? []);
  const [folders, setFolders] = useState<FolderItem[]>(
    () => clientCache.folders ?? []
  );
  const [tags, setTags] = useState<TagItem[]>(() => clientCache.tags ?? []);
  const [loading, setLoading] = useState<boolean>(() => clientCache.docs === null);
  const [syncing, setSyncing] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<NavFilter>({ kind: "all" });
  const [modalOpen, setModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<FolderItem | null>(null);
  const [deletingFolder, setDeletingFolder] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenuDocId, setOpenMenuDocId] = useState<string | null>(null);
  const [docToDelete, setDocToDelete] = useState<DocumentItem | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [gridMode, setGridMode] = useState<GridMode>("4");
  const [sortMode, setSortMode] = useState<SortMode>("updated");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const backupInputRef = useRef<HTMLInputElement>(null);
  const syncedRef = useRef(false);

  useEffect(() => {
    try {
      const savedPins = JSON.parse(localStorage.getItem(PINNED_KEY) || "[]");
      if (Array.isArray(savedPins)) setPinnedIds(savedPins);
    } catch {}
    const savedGrid = localStorage.getItem(GRID_KEY) as GridMode | null;
    if (savedGrid && ["2", "3", "4", "list"].includes(savedGrid)) {
      setGridMode(savedGrid);
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    const closeMenus = (e: MouseEvent) => {
      if (!(e.target as HTMLElement | null)?.closest("[data-card-menu]")) {
        setOpenMenuDocId(null);
      }
    };
    document.addEventListener("mousedown", closeMenus);
    return () => document.removeEventListener("mousedown", closeMenus);
  }, []);

  const fetchAll = useCallback(
    async (silent = false) => {
      if (!isLoaded) return;

      if (!isSignedIn) {
        const gDocs = loadGuestDocs();
        const gFolders = loadGuestFolders();
        const tagMap = new Map<string, number>();
        gDocs.forEach((d) =>
          d.tags.forEach((t) =>
            tagMap.set(t.tag.name, (tagMap.get(t.tag.name) || 0) + 1)
          )
        );
        const gTags: TagItem[] = Array.from(tagMap.entries()).map(([name, count]) => ({
          id: `local-tag-${name}`,
          name,
          _count: { documents: count },
        }));

        clientCache.docs = gDocs;
        clientCache.folders = gFolders;
        clientCache.tags = gTags;
        gDocs.forEach(cacheDocument);

        setDocs(gDocs);
        setFolders(gFolders);
        setTags(gTags);
        setLoading(false);
        return;
      }

      if (!syncedRef.current && hasPendingGuestDocs()) {
        syncedRef.current = true;
        setSyncing(true);
        try {
          const guestDocs = loadGuestDocs();
          const res = await fetch("/api/documents/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(guestDocs),
          });
          if (res.ok) {
            const data = await res.json();
            clearGuestStorage();
            showToast(`Synced ${data.imported} local notes to your cloud library`);
          }
        } finally {
          setSyncing(false);
        }
      }

      if (!silent && clientCache.docs === null) setLoading(true);
      try {
        const [docsRes, foldersRes, tagsRes] = await Promise.all([
          fetch("/api/documents"),
          fetch("/api/folders"),
          fetch("/api/tags"),
        ]);

        if (docsRes.ok) {
          const d: DocumentItem[] = await docsRes.json();
          clientCache.docs = d;
          d.forEach(cacheDocument);
          setDocs(d);
        }
        if (foldersRes.ok) {
          const f: FolderItem[] = await foldersRes.json();
          clientCache.folders = f;
          setFolders(f);
        }
        if (tagsRes.ok) {
          const t: TagItem[] = await tagsRes.json();
          clientCache.tags = t;
          setTags(t);
        }
      } finally {
        setLoading(false);
      }
    },
    [isLoaded, isSignedIn, showToast]
  );

  useEffect(() => {
    fetchAll(clientCache.docs !== null);
  }, [fetchAll]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = docs.filter((d) => {
      if (filter.kind === "pinned" && !pinnedIds.includes(d.id)) return false;
      if (filter.kind === "type" && d.type !== filter.value) return false;
      if (filter.kind === "favorites" && !d.favorite) return false;
      if (filter.kind === "folder" && d.folderId !== filter.folderId) return false;
      if (
        filter.kind === "tag" &&
        !d.tags.some((t) => t.tag.name === filter.tagName)
      ) {
        return false;
      }
      if (q) {
        const haystack = `${d.title} ${d.description} ${d.content}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aPin = pinnedIds.includes(a.id) ? 1 : 0;
      const bPin = pinnedIds.includes(b.id) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      if (sortMode === "title") return a.title.localeCompare(b.title);
      if (sortMode === "type") return a.type.localeCompare(b.type);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [docs, filter, search, pinnedIds, sortMode]);

  const togglePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setPinnedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [id, ...prev];
      localStorage.setItem(PINNED_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleCreateDoc = async (payload: {
    title: string;
    description: string;
    type: DocType;
    content: string;
    mediaUrl?: string | null;
    folderId: string | null;
    tags: string[];
  }) => {
    if (!isSignedIn) {
      const created = createGuestDoc(payload);
      cacheDocument(created);
      setDocs((prev) => [created, ...prev]);
      router.push(`/doc/${created.id}`);
      return;
    }

    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const created: DocumentItem = await res.json();
      cacheDocument(created);
      setDocs((prev) => [created, ...prev]);
      router.push(`/doc/${created.id}`);
    } else {
      showToast("Failed to create document");
    }
  };

  const handleToggleFavorite = async (
    e: React.MouseEvent,
    doc: DocumentItem
  ) => {
    e.stopPropagation();
    const nextFav = !doc.favorite;

    const updatedList = docs.map((d) =>
      d.id === doc.id ? { ...d, favorite: nextFav } : d
    );
    setDocs(updatedList);
    clientCache.docs = updatedList;
    cacheDocument({ ...doc, favorite: nextFav });

    if (!isSignedIn) {
      updateGuestDoc(doc.id, { favorite: nextFav });
      return;
    }

    await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: nextFav }),
    });
  };

  const handleMoveToFolder = async (doc: DocumentItem, folderId: string | null) => {
    const folder = folders.find((f) => f.id === folderId) ?? null;
    const updatedDoc: DocumentItem = {
      ...doc,
      folderId,
      folder: folder ? { id: folder.id, name: folder.name, color: folder.color } : null,
    };
    const nextList = docs.map((d) => (d.id === doc.id ? updatedDoc : d));
    setDocs(nextList);
    clientCache.docs = nextList;
    cacheDocument(updatedDoc);
    setOpenMenuDocId(null);

    if (!isSignedIn) {
      updateGuestDoc(doc.id, { folderId });
      showToast(folder ? `Moved to "${folder.name}"` : "Removed from folder");
      return;
    }

    const res = await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderId }),
    });
    if (res.ok) {
      showToast(folder ? `Moved to "${folder.name}"` : "Removed from folder");
      fetchAll(true);
    }
  };

  const handleDuplicateDoc = async (doc: DocumentItem) => {
    setOpenMenuDocId(null);
    const payload = {
      title: `${doc.title} (Copy)`,
      description: doc.description,
      type: doc.type,
      content: doc.content,
      mediaUrl: doc.mediaUrl ?? null,
      folderId: doc.folderId,
      tags: doc.tags.map((t) => t.tag.name),
    };
    if (!isSignedIn) {
      const created = createGuestDoc(payload);
      cacheDocument(created);
      setDocs((prev) => [created, ...prev]);
      showToast("Note duplicated");
      return;
    }

    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const created: DocumentItem = await res.json();
      cacheDocument(created);
      setDocs((prev) => [created, ...prev]);
      showToast("Note duplicated");
    }
  };

  const confirmDeleteDoc = async () => {
    if (!docToDelete) return;
    setDeletingDoc(true);
    try {
      if (!isSignedIn) {
        deleteGuestDoc(docToDelete.id);
      } else {
        const res = await fetch(`/api/documents/${docToDelete.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          showToast("Failed to delete document");
          return;
        }
      }
      removeCachedDocument(docToDelete.id);
      setDocs((prev) => prev.filter((d) => d.id !== docToDelete.id));
      setDocToDelete(null);
      showToast("Document deleted");
    } finally {
      setDeletingDoc(false);
    }
  };

  const handleCreateFolder = async (name: string, color = "#5b5ce2") => {
    if (!isSignedIn) {
      const newFolder: FolderItem = {
        id: `local-folder-${Date.now()}`,
        name,
        color,
        _count: { documents: 0 },
      };
      const next = [...folders, newFolder];
      saveGuestFolders(next);
      setFolders(next);
      clientCache.folders = next;
      showToast(`Folder "${name}" created`);
      return;
    }

    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, color }),
    });
    if (res.ok) {
      showToast(`Folder "${name}" created`);
      fetchAll(true);
    } else {
      showToast("Failed to create folder");
    }
  };

  const handleUpdateFolder = async (
    id: string,
    name: string,
    colorStyle: string
  ) => {
    const next = folders.map((f) =>
      f.id === id ? { ...f, name, color: colorStyle } : f
    );
    setFolders(next);
    clientCache.folders = next;
    if (!isSignedIn) {
      saveGuestFolders(next);
      showToast("Folder updated");
      return;
    }
    const res = await fetch(`/api/folders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, color: colorStyle }),
    });
    if (res.ok) {
      showToast("Folder updated");
      fetchAll(true);
    }
  };

  const confirmDeleteFolder = async (deleteDocs: boolean) => {
    if (!folderToDelete) return;
    const id = folderToDelete.id;
    setDeletingFolder(true);
    try {
      const next = folders.filter((f) => f.id !== id);
      setFolders(next);
      clientCache.folders = next;
      if (filter.kind === "folder" && filter.folderId === id) {
        setFilter({ kind: "all" });
      }

      if (deleteDocs) {
        const remaining = docs.filter((d) => d.folderId !== id);
        docs
          .filter((d) => d.folderId === id)
          .forEach((d) => removeCachedDocument(d.id));
        setDocs(remaining);
        clientCache.docs = remaining;
      }

      if (!isSignedIn) {
        saveGuestFolders(next);
        if (deleteDocs) {
          docs
            .filter((d) => d.folderId === id)
            .forEach((d) => deleteGuestDoc(d.id));
        }
        showToast(
          deleteDocs ? "Folder & notes deleted" : "Folder deleted"
        );
        setFolderToDelete(null);
        return;
      }

      const res = await fetch(
        `/api/folders/${id}?deleteDocs=${deleteDocs ? "true" : "false"}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        showToast(deleteDocs ? "Folder & notes deleted" : "Folder deleted");
        fetchAll(true);
      } else {
        showToast("Failed to delete folder");
      }
      setFolderToDelete(null);
    } finally {
      setDeletingFolder(false);
    }
  };

  const handleDropDocToFolder = async (
    docId: string,
    folderId: string | null
  ) => {
    const targetDoc = docs.find((d) => d.id === docId);
    if (!targetDoc || targetDoc.folderId === folderId) return;
    await handleMoveToFolder(targetDoc, folderId);
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const isImage = file.type.startsWith("image/");
      const type: DocType = isImage
        ? "IMAGE"
        : ["html", "htm"].includes(ext)
        ? "HTML"
        : ext === "pdf"
        ? "PDF"
        : ["csv", "xls", "xlsx"].includes(ext)
        ? "SHEET"
        : ["ppt", "pptx"].includes(ext)
        ? "SLIDE"
        : ["doc", "docx"].includes(ext)
        ? "RICHTEXT"
        : "MARKDOWN";
      const title = file.name.replace(/\.[^.]+$/, "");

      if (isImage) {
        const uploaded = await uploadImageWithImageKit(file);
        if (!isSignedIn) {
          const created = createGuestDoc({
            title,
            description: `Uploaded via ${uploaded.provider}`,
            type: "IMAGE",
            content: title,
            mediaUrl: uploaded.url,
            folderId: null,
            tags: [],
          });
          cacheDocument(created);
          setDocs((prev) => [created, ...prev]);
        } else {
          await fetch("/api/documents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description: `Uploaded via ${uploaded.provider}`,
              type: "IMAGE",
              content: title,
              mediaUrl: uploaded.url,
            }),
          });
          fetchAll(true);
        }
        showToast(`Uploaded ${file.name}`);
      } else if (type === "PDF") {
        const pdfData = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.readAsDataURL(file);
        });
        if (!isSignedIn) {
          const created = createGuestDoc({
            title,
            description: "Imported PDF",
            type: "PDF",
            content: "",
            pdfData,
            folderId: null,
            tags: [],
          });
          cacheDocument(created);
          setDocs((prev) => [created, ...prev]);
        } else {
          const res = await fetch("/api/documents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description: "Imported PDF",
              type: "PDF",
              content: "",
              pdfData,
            }),
          });
          if (res.ok) {
            const created: DocumentItem = await res.json();
            cacheDocument(created);
            setDocs((prev) => [created, ...prev]);
          }
        }
        showToast(`Imported ${file.name}`);
      } else {
        let content = "";
        if (ext === "docx") {
          content = await parseDocxToHtml(file);
        } else if (ext === "pptx") {
          content = await parsePptxToSlidesMarkdown(file);
        } else if (["doc", "ppt", "xls", "xlsx"].includes(ext)) {
          content =
            type === "SLIDE"
              ? `# ${title}\n\nImported presentation (${file.name})\n\n---\n\n## Slide 2\n\nEdit your slides here…`
              : type === "SHEET"
              ? JSON.stringify([["Imported File", file.name], ["Size", `${Math.round(file.size / 1024)} KB`]])
              : `<h1>${title}</h1><p>Imported Word document: <strong>${file.name}</strong> (${Math.round(file.size / 1024)} KB).</p>`;
        } else {
          const text = await file.text();
          content =
            type === "SHEET" ? JSON.stringify(parseSheetData(text)) : text;
        }
        if (!isSignedIn) {
          const created = createGuestDoc({
            title,
            description: "Imported file",
            type,
            content,
            folderId: null,
            tags: [],
          });
          cacheDocument(created);
          setDocs((prev) => [created, ...prev]);
        } else {
          await fetch("/api/documents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description: "Imported file",
              type,
              content,
            }),
          });
          fetchAll(true);
        }
        showToast(`Imported ${file.name}`);
      }
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(docs, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "paperstack-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 800);
    showToast("Backup downloaded");
  };

  const handleImportBackup = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!isSignedIn) {
        if (!Array.isArray(parsed)) throw new Error("Invalid");
        for (const item of parsed) {
          createGuestDoc({
            title: String(item.title || "Imported document"),
            description: String(item.desc || item.description || ""),
            type: String(item.type || "MARKDOWN").toUpperCase() as DocType,
            content: String(item.content || ""),
            pdfData: item.pdfData ? String(item.pdfData) : null,
            mediaUrl: item.mediaUrl ? String(item.mediaUrl) : null,
            folderId: null,
            tags: [],
          });
        }
        fetchAll(true);
        showToast(`Restored ${parsed.length} local documents`);
        return;
      }

      const res = await fetch("/api/documents/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Restored ${data.imported} documents`);
        fetchAll(true);
      } else {
        showToast("Invalid backup format");
      }
    } catch {
      showToast("Invalid JSON file");
    }
  };

  return (
    <div className="min-h-screen flex">
      <Sidebar
        activeFilter={filter}
        onSelectFilter={(f) => {
          setFilter(f);
          setSettingsOpen(false);
        }}
        folders={folders}
        tags={tags}
        onOpenCreateFolder={() => setCreateFolderOpen(true)}
        onRequestDeleteFolder={(folder) => setFolderToDelete(folder)}
        onDropDocToFolder={handleDropDocToFolder}
        onOpenSettings={() => setSettingsOpen(true)}
        isSignedIn={Boolean(isSignedIn)}
        userName={user?.fullName || user?.firstName || undefined}
        userEmail={user?.primaryEmailAddress?.emailAddress}
        userImageUrl={user?.imageUrl}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 md:ml-[var(--sidebar-w)] min-w-0">
        {settingsOpen ? (
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            folders={folders}
            totalDocs={docs.length}
            pinnedCount={pinnedIds.length}
            favoritesCount={docs.filter((d) => d.favorite).length}
            onOpenCreateFolder={() => setCreateFolderOpen(true)}
            onUpdateFolder={handleUpdateFolder}
            onRequestDeleteFolder={(folder) => setFolderToDelete(folder)}
            onImportBackup={() => backupInputRef.current?.click()}
            onExportBackup={handleExportBackup}
            isSignedIn={Boolean(isSignedIn)}
            userName={user?.fullName || user?.firstName || undefined}
            userEmail={user?.primaryEmailAddress?.emailAddress}
          />
        ) : (
        <>
        {/* Topbar */}
        <header className="h-[68px] sticky top-0 z-20 bg-[var(--bg)]/85 backdrop-blur-md border-b border-[var(--line)] flex items-center gap-2 px-4 md:px-8">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] grid place-items-center hover:bg-[var(--panel2)] shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="relative flex-1 max-w-[480px]">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your library…"
              className="w-full py-2.5 pl-10 pr-4 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <button
            onClick={() => setSettingsOpen(true)}
            title="Themes, fonts & workspace settings"
            className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] grid place-items-center hover:bg-[var(--panel2)] shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={toggleTheme}
            title="Toggle light/dark"
            className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] grid place-items-center hover:bg-[var(--panel2)] shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shadow-md shadow-[#5b5ce2]/25 hover:opacity-90 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New</span>
          </button>
        </header>

        {/* Guest Mode Banner */}
        {isLoaded && !isSignedIn && (
          <div className="bg-[var(--accent-light)] border-b border-[var(--accent)]/20 px-4 md:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--text)]">
              <HardDrive className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span>
                <strong>Local Guest Mode:</strong> Notes are saved in your browser.
                Sign up to automatically sync them to PostgreSQL.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/sign-in"
                className="px-3 py-1 rounded-lg border border-[var(--line-strong)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:opacity-90"
              >
                <Sparkles className="w-3 h-3" />
                <span>Sign up & Sync</span>
              </Link>
            </div>
          </div>
        )}

        {/* Cloud Syncing Indicator */}
        {syncing && (
          <div className="bg-[var(--accent-light)] border-b border-[var(--accent)]/20 px-4 md:px-8 py-2 flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
            <Cloud className="w-4 h-4 animate-pulse" />
            <span>Syncing your local notes to PostgreSQL…</span>
          </div>
        )}

        {/* Content */}
        <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 pb-20">
          {/* Structured Dashboard Hero */}
          <div className="bg-[var(--panel)] border border-[var(--line)] rounded-[22px] p-5 md:p-7 mb-6 shadow-[var(--shadow)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.14em] uppercase text-[var(--accent)]">
                {isSignedIn ? (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Cloud Publishing Desk</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Local-First Workspace</span>
                  </>
                )}
              </div>
              <h1 className="text-2xl md:text-4xl font-bold tracking-tight mt-1.5 mb-1.5">
                Write. Preview. Keep.
              </h1>
              <p className="text-[var(--muted)] max-w-[620px] text-xs md:text-sm leading-relaxed">
                Block Pages, Markdown, HTML, Docs, Sheets, Slides, Images, and
                PDFs in one organized workspace.
              </p>

              {/* Quick Stats Row */}
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] text-[11px] font-semibold">
                  {docs.length} Notes
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] text-[11px] font-semibold">
                  {pinnedIds.length} Pinned
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] text-[11px] font-semibold">
                  {docs.filter((d) => d.favorite).length} Favorites
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] text-[11px] font-semibold">
                  {folders.length} Folders
                </span>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap shrink-0">
              <button
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel2)]/60 text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload file / image</span>
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shadow-md shadow-[#5b5ce2]/25 hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create document</span>
              </button>
            </div>
          </div>

          {/* Filter Pills + Sort + Grid Column Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  { label: "All Notes", f: { kind: "all" } },
                  { label: "Pinned", f: { kind: "pinned" } },
                  { label: "Pages", f: { kind: "type", value: "PAGE" } },
                  { label: "Canvas", f: { kind: "type", value: "CANVAS" } },
                  { label: "Markdown", f: { kind: "type", value: "MARKDOWN" } },
                  { label: "HTML", f: { kind: "type", value: "HTML" } },
                  { label: "Docs", f: { kind: "type", value: "RICHTEXT" } },
                  { label: "Sheets", f: { kind: "type", value: "SHEET" } },
                  { label: "Slides", f: { kind: "type", value: "SLIDE" } },
                  { label: "Images", f: { kind: "type", value: "IMAGE" } },
                  { label: "PDF", f: { kind: "type", value: "PDF" } },
                  { label: "Favorites", f: { kind: "favorites" } },
                ] as { label: string; f: NavFilter }[]
              ).map((pill) => {
                const active =
                  pill.f.kind === filter.kind &&
                  (pill.f.kind !== "type" ||
                    (filter.kind === "type" && pill.f.value === filter.value));
                return (
                  <button
                    key={pill.label}
                    onClick={() => setFilter(pill.f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                      active
                        ? "bg-[var(--text)] text-[var(--bg)] border-[var(--text)]"
                        : "bg-[var(--panel)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--text)]"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* Sort & Grid Columns */}
            <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--muted)]" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="bg-transparent outline-none font-semibold text-xs"
                >
                  <option value="updated">Last Edited</option>
                  <option value="title">Title (A–Z)</option>
                  <option value="type">Type</option>
                </select>
              </div>

              <div className="hidden sm:flex items-center gap-0.5 p-1 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
                {(
                  [
                    { id: "2", label: "2 Columns", Icon: Columns2 },
                    { id: "3", label: "3 Columns", Icon: Columns3 },
                    { id: "4", label: "4 Columns", Icon: LayoutGrid },
                    { id: "list", label: "List View", Icon: ListIcon },
                  ] as { id: GridMode; label: string; Icon: React.ComponentType<{ className?: string }> }[]
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={() => {
                      setGridMode(id);
                      localStorage.setItem(GRID_KEY, id);
                    }}
                    title={label}
                    className={`p-1.5 rounded-lg transition ${
                      gridMode === id
                        ? "bg-[var(--panel2)] text-[var(--accent)]"
                        : "text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-[275px] rounded-[18px] bg-[var(--panel)] border border-[var(--line)] p-4 flex flex-col gap-3 animate-pulse"
                >
                  <div className="flex justify-between">
                    <div className="h-5 w-20 rounded bg-[var(--panel2)]" />
                    <div className="h-7 w-7 rounded-lg bg-[var(--panel2)]" />
                  </div>
                  <div className="h-5 w-3/4 rounded bg-[var(--panel2)]" />
                  <div className="h-3.5 w-1/2 rounded bg-[var(--panel2)]" />
                  <div className="flex-1 rounded-xl bg-[var(--panel2)]" />
                  <div className="h-3 w-full rounded bg-[var(--panel2)]" />
                </div>
              ))}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="text-center py-16 px-5 border border-dashed border-[var(--line)] rounded-[20px] text-[var(--muted)] bg-[var(--panel)]/50">
              <EmptyLibraryIllustration />
              <strong className="text-base text-[var(--text)] block mb-1">
                No documents found
              </strong>
              <p className="text-sm mb-4">
                Create a new document or adjust your search and filters.
              </p>
              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shadow-md shadow-[#5b5ce2]/25"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create document</span>
              </button>
            </div>
          ) : (
            <div
              className={
                gridMode === "list"
                  ? "grid grid-cols-1 gap-3"
                  : gridMode === "2"
                  ? "grid grid-cols-1 sm:grid-cols-2 gap-4"
                  : gridMode === "3"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                  : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
              }
            >
              {filteredDocs.map((doc) => {
                const { label, Icon } = TYPE_META[doc.type] ?? TYPE_META.MARKDOWN;
                const menuOpen = openMenuDocId === doc.id;
                const isPinned = pinnedIds.includes(doc.id);
                return (
                  <article
                    key={doc.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/paperstack-doc-id", doc.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onClick={() => {
                      cacheDocument(doc);
                      router.push(`/doc/${doc.id}`);
                    }}
                    className={`group relative bg-[var(--panel)] border rounded-[18px] p-4 flex flex-col shadow-[var(--shadow)] cursor-pointer transition duration-150 hover:-translate-y-0.5 hover:border-[var(--accent)]/50 ${
                      isPinned ? "border-[var(--accent)]/40" : "border-[var(--line)]"
                    } ${gridMode === "list" ? "min-h-[110px]" : "min-h-[275px]"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider px-2 py-1 rounded-md bg-[var(--panel2)] text-[var(--muted)]">
                          <Icon className="w-3 h-3 text-[var(--accent)]" />
                          {label}
                        </span>
                        {isPinned && (
                          <span className="text-[10px] font-bold px-1.5 py-1 rounded-md bg-[var(--accent-light)] text-[var(--accent)] inline-flex items-center gap-0.5">
                            <Pin className="w-2.5 h-2.5" />
                          </span>
                        )}
                        {doc.isPublic && (
                          <span
                            title="Publicly shared"
                            className="text-[10px] font-bold px-1.5 py-1 rounded-md bg-[var(--accent-light)] text-[var(--accent)] inline-flex items-center gap-1"
                          >
                            <Globe className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => togglePin(e, doc.id)}
                          title={isPinned ? "Unpin note" : "Pin note"}
                          className="w-7 h-7 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)] transition"
                        >
                          <Pin
                            className={`w-3.5 h-3.5 ${
                              isPinned
                                ? "text-[var(--accent)] fill-[var(--accent)]"
                                : "text-[var(--muted)]"
                            }`}
                          />
                        </button>
                        <button
                          onClick={(e) => handleToggleFavorite(e, doc)}
                          title="Toggle favorite"
                          className="w-7 h-7 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)] transition"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              doc.favorite
                                ? "fill-amber-400 text-amber-400"
                                : "text-[var(--muted)]"
                            }`}
                          />
                        </button>

                        {/* Quick Manage Menu */}
                        <div
                          data-card-menu
                          className="relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuDocId(menuOpen ? null : doc.id);
                            }}
                            title="Manage note"
                            className="w-7 h-7 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)] transition"
                          >
                            <MoreVertical className="w-3.5 h-3.5 text-[var(--muted)]" />
                          </button>

                          {menuOpen && (
                            <div className="absolute right-0 mt-1.5 w-52 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-1.5 z-40 grid gap-0.5 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  cacheDocument(doc);
                                  window.open(`/doc/${doc.id}`, "_blank");
                                  setOpenMenuDocId(null);
                                }}
                                className="flex items-center gap-2 px-2.5 py-2 rounded-lg font-semibold hover:bg-[var(--panel2)] text-left"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Open in new tab</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDuplicateDoc(doc)}
                                className="flex items-center gap-2 px-2.5 py-2 rounded-lg font-semibold hover:bg-[var(--panel2)] text-left"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Duplicate</span>
                              </button>

                              <div className="px-2.5 py-1.5 border-t border-b border-[var(--line)] my-1">
                                <div className="text-[10px] font-bold uppercase text-[var(--muted)] mb-1">
                                  Move to folder
                                </div>
                                <select
                                  value={doc.folderId || ""}
                                  onChange={(e) =>
                                    handleMoveToFolder(
                                      doc,
                                      e.target.value || null
                                    )
                                  }
                                  className="w-full px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                                >
                                  <option value="">No folder</option>
                                  {folders.map((f) => (
                                    <option key={f.id} value={f.id}>
                                      {f.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuDocId(null);
                                  setDocToDelete(doc);
                                }}
                                className="flex items-center gap-2 px-2.5 py-2 rounded-lg font-semibold text-[var(--danger)] hover:bg-[var(--panel2)] text-left"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <h3 className="mt-3 mb-1 text-[15px] font-bold tracking-tight truncate group-hover:text-[var(--accent)] transition-colors">
                      {doc.title || "Untitled"}
                    </h3>
                    <p className="text-xs text-[var(--muted)] mb-3 truncate">
                      {doc.description || "No description"}
                    </p>

                    {/* Card Preview (hidden in compact List View) */}
                    {gridMode !== "list" && (
                      <div className="relative flex-1 min-h-[115px] max-h-[140px] border border-[var(--line)] bg-[var(--panel2)] rounded-xl overflow-hidden">
                      {doc.type === "HTML" ? (
                        <div className="w-full h-full overflow-hidden relative bg-white">
                          <iframe
                            title={doc.title}
                            sandbox="allow-scripts"
                            srcDoc={doc.content || ""}
                            className="border-0 pointer-events-none origin-top-left"
                            style={{
                              width: "222%",
                              height: "222%",
                              transform: "scale(0.45)",
                            }}
                          />
                        </div>
                      ) : doc.type === "IMAGE" ? (
                        doc.mediaUrl ? (
                          <img
                            src={doc.mediaUrl}
                            alt={doc.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[var(--muted)]">
                            <ImageIcon className="w-6 h-6 text-[var(--accent)]" />
                            <span className="text-[11px]">No image</span>
                          </div>
                        )
                      ) : doc.type === "CANVAS" ? (
                        <TldrawMiniPreview snapshotJson={doc.content} />
                      ) : doc.type === "PAGE" ? (
                        <div className="p-3 h-full space-y-1.5 overflow-hidden">
                          {parsePageBlocks(doc.content)
                            .slice(0, 3)
                            .map((blk) => (
                              <div
                                key={blk.id}
                                className="px-2 py-1 rounded-md bg-[var(--panel)] border border-[var(--line)] text-[10px] truncate"
                              >
                                <span className="font-bold uppercase text-[var(--accent)] mr-1.5">
                                  {blk.type}
                                </span>
                                <span className="text-[var(--muted)]">
                                  {blk.text || blk.title || blk.url || "Block"}
                                </span>
                              </div>
                            ))}
                        </div>
                      ) : doc.type === "SHEET" ? (
                        <div className="p-2 h-full overflow-hidden">
                          <table className="w-full text-[9px] border-collapse">
                            <tbody>
                              {parseSheetData(doc.content)
                                .slice(0, 4)
                                .map((row, ri) => (
                                  <tr
                                    key={ri}
                                    className={ri === 0 ? "font-bold bg-[var(--panel)]" : ""}
                                  >
                                    {row.slice(0, 3).map((cell, ci) => (
                                      <td
                                        key={ci}
                                        className="border border-[var(--line)] px-1.5 py-1 truncate max-w-[65px]"
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      ) : doc.type === "PDF" ? (
                        doc.content && doc.content.trim() ? (
                          <div className="p-3 h-full">
                            <div
                              className="mini-prose"
                              dangerouslySetInnerHTML={{ __html: doc.content }}
                            />
                          </div>
                        ) : !doc.id.startsWith("local-") ? (
                          <div className="w-full h-full overflow-hidden bg-white">
                            <iframe
                              title={doc.title}
                              src={`/api/documents/${doc.id}/pdf#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                              className="w-full h-full border-0 pointer-events-none bg-white"
                            />
                          </div>
                        ) : doc.pdfData ? (
                          <div className="w-full h-full overflow-hidden bg-white">
                            <iframe
                              title={doc.title}
                              src={doc.pdfData}
                              className="w-full h-full border-0 pointer-events-none bg-white"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full p-3 flex items-center justify-center">
                            <div className="w-full max-w-[160px] h-full bg-[var(--panel)] border border-[var(--line)] rounded-lg p-2.5 shadow-xs flex flex-col justify-between">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500">
                                  PDF
                                </span>
                                <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--muted)]" />
                              </div>
                              <div className="text-[10px] font-semibold truncate text-[var(--text)]">
                                {doc.title || "PDF Document"}
                              </div>
                            </div>
                          </div>
                        )
                      ) : (
                        <div className="p-3 h-full">
                          <div
                            className="mini-prose"
                            dangerouslySetInnerHTML={{
                              __html:
                                doc.type === "MARKDOWN" || doc.type === "SLIDE"
                                  ? renderMarkdown(
                                      (doc.content || "").split(/\r?\n---\r?\n/)[0]
                                    )
                                  : doc.content || "<p>Empty document</p>",
                            }}
                          />
                        </div>
                      )}
                    </div>
                    )}

                    {/* Folder & Tags */}
                    {(doc.folder || doc.tags.length > 0) && (
                      <div className="flex flex-wrap gap-1 mt-2.5">
                        {doc.folder && (() => {
                          const { color, iconId } = parseFolderStyle(doc.folder.color);
                          const FIcon = getFolderIconComponent(iconId);
                          return (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--panel2)] text-[var(--text)]">
                              <FIcon className="w-2.5 h-2.5" style={{ color }} />
                              {doc.folder.name}
                            </span>
                          );
                        })()}
                        {doc.tags.slice(0, 3).map((t) => (
                          <span
                            key={t.tag.id}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--panel2)] text-[var(--muted)]"
                          >
                            #{t.tag.name}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="text-[11px] text-[var(--muted)] flex justify-between mt-3 pt-2 border-t border-dashed border-[var(--line)]">
                      <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                      <span>{(doc.content?.length ?? 0).toLocaleString()} chars</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        </>
        )}
      </main>

      <NewDocModal
        open={modalOpen}
        folders={folders}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateDoc}
      />

      <UploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUploadFiles={handleUploadFiles}
      />

      <CreateFolderModal
        open={createFolderOpen}
        onClose={() => setCreateFolderOpen(false)}
        onCreate={handleCreateFolder}
      />

      <DeleteFolderModal
        folder={folderToDelete}
        deleting={deletingFolder}
        onClose={() => setFolderToDelete(null)}
        onConfirm={confirmDeleteFolder}
      />

      <DeleteDocModal
        doc={docToDelete}
        deleting={deletingDoc}
        onClose={() => setDocToDelete(null)}
        onConfirm={confirmDeleteDoc}
      />

      <input
        ref={backupInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          handleImportBackup(e.target.files);
          e.target.value = "";
        }}
      />

      {toastMsg && (
        <div className="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2 bg-[var(--text)] text-[var(--bg)] px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
