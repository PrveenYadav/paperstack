"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  FileCode2,
  FileText,
  Type,
  FileSpreadsheet,
  Star,
  Pin,
  FolderPlus,
  Folder,
  Trash2,
  Hash,
  X,
  LogIn,
  Table2,
  Presentation,
  Image as ImageIcon,
  Settings,
  Blocks,
  ChevronRight,
  PenTool,
  Code2,
} from "lucide-react";
import { DocType, FolderItem, TagItem } from "@/types/paperstack";
import { getFolderIconComponent, parseFolderStyle } from "@/lib/folderMeta";

export type NavFilter =
  | { kind: "all" }
  | { kind: "pinned" }
  | { kind: "type"; value: DocType }
  | { kind: "favorites" }
  | { kind: "folder"; folderId: string }
  | { kind: "tag"; tagName: string };

interface SidebarProps {
  activeFilter: NavFilter;
  onSelectFilter: (filter: NavFilter) => void;
  folders: FolderItem[];
  tags: TagItem[];
  counts?: Record<string, number>;
  onOpenCreateFolder: () => void;
  onRequestDeleteFolder: (folder: FolderItem) => void;
  onDropDocToFolder: (docId: string, folderId: string | null) => void;
  onOpenSettings: () => void;
  isSignedIn: boolean;
  userName?: string;
  userEmail?: string;
  userImageUrl?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SIDEBAR_KEY = "paperstack-sidebar-w";

export function Sidebar({
  activeFilter,
  onSelectFilter,
  folders,
  tags,
  counts,
  onOpenCreateFolder,
  onRequestDeleteFolder,
  onDropDocToFolder,
  onOpenSettings,
  isSignedIn,
  userName,
  userEmail,
  userImageUrl,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [sidebarW, setSidebarW] = useState(284);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const resizerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY);
    if (saved) {
      const w = parseInt(saved, 10);
      if (w >= 230 && w <= 460) {
        setSidebarW(w);
        document.documentElement.style.setProperty("--sidebar-w", `${w}px`);
      }
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    resizerRef.current?.setPointerCapture(e.pointerId);
    document.body.style.cursor = "col-resize";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const newW = Math.min(460, Math.max(230, e.clientX));
    setSidebarW(newW);
    document.documentElement.style.setProperty("--sidebar-w", `${newW}px`);
    localStorage.setItem(SIDEBAR_KEY, String(newW));
  };

  const stopDrag = () => {
    if (!isDragging) return;
    setIsDragging(false);
    document.body.style.cursor = "";
  };

  const isNavActive = (kind: string, val?: string) => {
    if (activeFilter.kind !== kind) return false;
    if (kind === "type" && "value" in activeFilter) return activeFilter.value === val;
    if (kind === "folder" && "folderId" in activeFilter) return activeFilter.folderId === val;
    if (kind === "tag" && "tagName" in activeFilter) return activeFilter.tagName === val;
    return true;
  };

  const selectAndClose = (f: NavFilter) => {
    onSelectFilter(f);
    onCloseMobile();
  };

  const displayName = userName || (isSignedIn ? "Account" : "Guest User");
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebarBody = (
    <>
      {/* Brand */}
      <div className="flex items-center justify-between gap-2 px-2 pb-4 shrink-0">
        <div className="flex items-center gap-2 font-extrabold text-lg tracking-tight min-w-0">
          <div className="w-9 h-9 rounded-[11px] overflow-hidden shrink-0 shadow-md">
            <img
              src="/paperstack_icon.svg"
              alt="Paperstack"
              className="w-full h-full object-cover scale-125"
            />
          </div>
          <span className="font-editorial truncate">Paperstack</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isSignedIn && (
            <Link
              href="/sign-in"
              title="Sign in to sync"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-light)] text-[var(--accent)] text-xs font-bold whitespace-nowrap shrink-0 hover:opacity-90"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Sign in</span>
            </Link>
          )}
          <button
            onClick={onCloseMobile}
            className="md:hidden w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Primary Navigation (All Notes -> Favorites) */}
      <nav className="grid gap-1 max-h-[38vh] overflow-y-auto subtle-scrollbar pr-1 shrink-0">
        {[
          { label: "All Notes", countKey: "all", icon: LayoutGrid, filter: { kind: "all" } as NavFilter, active: isNavActive("all") },
          { label: "Pinned", countKey: "pinned", icon: Pin, filter: { kind: "pinned" } as NavFilter, active: isNavActive("pinned") },
          { label: "Favorites", countKey: "favorites", icon: Star, filter: { kind: "favorites" } as NavFilter, active: isNavActive("favorites") },
          { label: "Pages", countKey: "PAGE", icon: Blocks, filter: { kind: "type", value: "PAGE" } as NavFilter, active: isNavActive("type", "PAGE") },
          { label: "Canvas", countKey: "CANVAS", icon: PenTool, filter: { kind: "type", value: "CANVAS" } as NavFilter, active: isNavActive("type", "CANVAS") },
          { label: "Markdown", countKey: "MARKDOWN", icon: FileText, filter: { kind: "type", value: "MARKDOWN" } as NavFilter, active: isNavActive("type", "MARKDOWN") },
          { label: "Code", countKey: "CODE", icon: Code2, filter: { kind: "type", value: "CODE" } as NavFilter, active: isNavActive("type", "CODE") },
          { label: "HTML", countKey: "HTML", icon: FileCode2, filter: { kind: "type", value: "HTML" } as NavFilter, active: isNavActive("type", "HTML") },
          { label: "Docs", countKey: "RICHTEXT", icon: Type, filter: { kind: "type", value: "RICHTEXT" } as NavFilter, active: isNavActive("type", "RICHTEXT") },
          { label: "Sheets", countKey: "SHEET", icon: Table2, filter: { kind: "type", value: "SHEET" } as NavFilter, active: isNavActive("type", "SHEET") },
          { label: "Slides", countKey: "SLIDE", icon: Presentation, filter: { kind: "type", value: "SLIDE" } as NavFilter, active: isNavActive("type", "SLIDE") },
          { label: "Images", countKey: "IMAGE", icon: ImageIcon, filter: { kind: "type", value: "IMAGE" } as NavFilter, active: isNavActive("type", "IMAGE") },
          { label: "PDF", countKey: "PDF", icon: FileSpreadsheet, filter: { kind: "type", value: "PDF" } as NavFilter, active: isNavActive("type", "PDF") },
        ].map((item) => {
          const Icon = item.icon;
          const isAllNotesDrop = item.label === "All Notes";
          const isDropHovered = isAllNotesDrop && dragOverFolderId === "__none__";
          const count = counts?.[item.countKey];
          return (
            <button
              key={item.label}
              onClick={() => selectAndClose(item.filter)}
              onDragOver={(e) => {
                if (!isAllNotesDrop) return;
                if (e.dataTransfer.types.includes("text/paperstack-doc-id")) {
                  e.preventDefault();
                  setDragOverFolderId("__none__");
                }
              }}
              onDragLeave={() => {
                if (isAllNotesDrop) setDragOverFolderId(null);
              }}
              onDrop={(e) => {
                if (!isAllNotesDrop) return;
                e.preventDefault();
                setDragOverFolderId(null);
                const docId = e.dataTransfer.getData("text/paperstack-doc-id");
                if (docId) onDropDocToFolder(docId, null);
              }}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-[11px] text-sm transition ${
                isDropHovered
                  ? "ring-2 ring-[var(--accent)] bg-[var(--accent-light)] text-[var(--text)] font-bold"
                  : item.active
                  ? "bg-[var(--panel2)] text-[var(--text)] font-bold"
                  : "text-[var(--muted)] hover:bg-[var(--panel2)] hover:text-[var(--text)] font-medium"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${item.active ? "text-[var(--accent)]" : ""}`} />
              <span className="truncate flex-1 text-left">{item.label}</span>
              {typeof count === "number" && (
                <span className="text-[11px] font-mono opacity-65 tabular-nums">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Folders & Tags Scrollable Area */}
      <div className="mt-4 pt-3 border-t border-[var(--line)] flex-1 min-h-0 overflow-y-auto subtle-scrollbar pr-1 space-y-5">
        <div>
          <div className="flex items-center justify-between px-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Folders
            </span>
            <button
              onClick={onOpenCreateFolder}
              title="New folder"
              className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel2)]"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid gap-0.5">
            {folders.map((folder) => {
              const isDropTarget = dragOverFolderId === folder.id;
              const { color, iconId } = parseFolderStyle(folder.color);
              const FolderIcon = getFolderIconComponent(iconId);
              return (
              <div
                key={folder.id}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes("text/paperstack-doc-id")) {
                    e.preventDefault();
                    setDragOverFolderId(folder.id);
                  }
                }}
                onDragLeave={() => setDragOverFolderId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverFolderId(null);
                  const docId = e.dataTransfer.getData("text/paperstack-doc-id");
                  if (docId) onDropDocToFolder(docId, folder.id);
                }}
                className={`group flex items-center justify-between px-2.5 py-1.5 rounded-[10px] text-xs cursor-pointer transition ${
                  isDropTarget
                    ? "ring-2 ring-[var(--accent)] bg-[var(--accent-light)] text-[var(--text)] font-bold"
                    : isNavActive("folder", folder.id)
                    ? "bg-[var(--panel2)] text-[var(--text)] font-bold"
                    : "text-[var(--muted)] hover:bg-[var(--panel2)] hover:text-[var(--text)]"
                }`}
                onClick={() => selectAndClose({ kind: "folder", folderId: folder.id })}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FolderIcon
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color }}
                  />
                  <span className="truncate">{folder.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] opacity-70">
                    {folder._count?.documents ?? 0}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDeleteFolder(folder);
                    }}
                    title="Delete folder"
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-[var(--danger)]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              );
            })}
            {folders.length === 0 && (
              <p className="px-2 text-[11px] text-[var(--muted)] opacity-70">
                No folders yet
              </p>
            )}
          </div>
        </div>

        {tags.length > 0 && (
          <div>
            <div className="px-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Tags
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 px-2">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => selectAndClose({ kind: "tag", tagName: tag.name })}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border transition ${
                    isNavActive("tag", tag.name)
                      ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                      : "bg-[var(--panel2)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--text)]"
                  }`}
                >
                  <Hash className="w-2.5 h-2.5" />
                  {tag.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Single User / Account Profile Footer (opens Full-Screen Settings) */}
      <div className="mt-auto border-t border-[var(--line)] pt-3 shrink-0">
        <button
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-[var(--panel2)]/70 hover:bg-[var(--panel2)] border border-[var(--line)] transition text-left"
        >
          {userImageUrl ? (
            <img
              src={userImageUrl}
              alt={displayName}
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center text-xs font-extrabold shrink-0">
              {initials}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold truncate text-[var(--text)]">
              {displayName}
            </div>
            <div className="text-[10px] text-[var(--muted)] truncate">
              {userEmail || "Settings, themes & backups"}
            </div>
          </div>
          <Settings className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
          <ChevronRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Fixed Resizable Sidebar */}
      <aside
        style={{ width: `${sidebarW}px` }}
        className="fixed inset-y-0 left-0 z-30 hidden md:flex flex-col bg-[var(--panel)] border-r border-[var(--line)] px-3.5 py-5 select-none"
      >
        <div
          ref={resizerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          title="Drag to resize sidebar"
          className="group/resizer absolute top-0 -right-1 w-2 h-full cursor-col-resize z-35 flex justify-center"
        >
          <div
            className={`w-[2px] h-full transition-colors duration-150 ${
              isDragging
                ? "bg-[var(--accent)]"
                : "bg-transparent group-hover/resizer:bg-[var(--accent)]/80"
            }`}
          />
        </div>
        {sidebarBody}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full flex flex-col bg-[var(--panel)] border-r border-[var(--line)] px-4 py-5 shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
