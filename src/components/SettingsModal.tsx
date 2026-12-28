"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import {
  Palette,
  Type,
  FolderCog,
  Trash2,
  User,
  Database,
  Upload,
  Download,
  Moon,
  Sun,
  LogIn,
  Sparkles,
  FileText,
  ArrowLeft,
  Menu,
  FolderPlus,
} from "lucide-react";
import {
  getFolderIconComponent,
  parseFolderStyle,
} from "@/lib/folderMeta";
import { EditFolderModal } from "./FolderModal";
import {
  ACCENT_PALETTES,
  DESIGN_PRESETS,
  FONT_PRESETS,
  FONT_SIZE_PRESETS,
  THEME_PRESETS,
  useTheme,
} from "./ThemeProvider";
import { FolderItem } from "@/types/paperstack";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenMobileMenu: () => void;
  folders: FolderItem[];
  totalDocs: number;
  pinnedCount: number;
  favoritesCount: number;
  onOpenCreateFolder: () => void;
  onUpdateFolder: (id: string, name: string, colorStyle: string) => Promise<void>;
  onRequestDeleteFolder: (folder: FolderItem) => void;
  onImportBackup: () => void;
  onExportBackup: () => void;
  isSignedIn: boolean;
  userName?: string;
  userEmail?: string;
}

type SettingsTab = "account" | "appearance" | "folders" | "data";

export function SettingsModal({
  open,
  onClose,
  onOpenMobileMenu,
  folders,
  totalDocs,
  pinnedCount,
  favoritesCount,
  onOpenCreateFolder,
  onUpdateFolder,
  onRequestDeleteFolder,
  onImportBackup,
  onExportBackup,
  isSignedIn,
  userName,
  userEmail,
}: SettingsModalProps) {
  const {
    theme,
    designPreset,
    themePreset,
    accentId,
    fontPreset,
    fontSizePreset,
    setDesignPreset,
    setThemePreset,
    setAccentId,
    setFontPreset,
    setFontSizePreset,
    toggleTheme,
  } = useTheme();

  const [tab, setTab] = useState<SettingsTab>("account");
  const [editingFolder, setEditingFolder] = useState<FolderItem | null>(null);

  if (!open) return null;

  const navItems: { id: SettingsTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "account", label: "Account & Profile", Icon: User },
    { id: "appearance", label: "Themes & Fonts", Icon: Palette },
    { id: "folders", label: "Manage Folders", Icon: FolderCog },
    { id: "data", label: "Backups & Data", Icon: Database },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      {/* Top Header (inside main pane, keeping Sidebar visible!) */}
      <header className="h-[68px] shrink-0 sticky top-0 z-20 bg-[var(--bg)]/85 backdrop-blur-md border-b border-[var(--line)] px-4 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] grid place-items-center hover:bg-[var(--panel2)]"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-[12px] overflow-hidden shrink-0 shadow-sm">
            <img
              src="/paperstack_icon.svg"
              alt="Paperstack"
              className="w-full h-full object-cover scale-125"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm md:text-base font-bold leading-tight truncate">
              Account &amp; Settings
            </h2>
            <p className="hidden sm:block text-[11px] text-[var(--muted)] truncate">
              Themes, palettes, fonts, folders, and backups
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Back to Notes</span>
        </button>
      </header>

      {/* Body */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row max-w-[1180px] w-full mx-auto p-4 md:p-8 gap-6 overflow-y-auto subtle-scrollbar">
        {/* Settings Nav */}
        <aside className="w-full md:w-60 shrink-0 flex md:flex-col gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${tab === id
                  ? "bg-[var(--panel)] border border-[var(--line)] text-[var(--text)] shadow-xs"
                  : "text-[var(--muted)] hover:bg-[var(--panel)]/60 hover:text-[var(--text)]"
                }`}
            >
              <Icon
                className={`w-4 h-4 ${tab === id ? "text-[var(--accent)]" : ""
                  }`}
              />
              <span>{label}</span>
            </button>
          ))}
        </aside>

        {/* Settings Panel */}
        <div className="flex-1 bg-[var(--panel)] border border-[var(--line)] rounded-[22px] p-5 md:p-8 shadow-[var(--shadow)] space-y-6 overflow-y-auto subtle-scrollbar">
          {tab === "account" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
                <div className="flex items-center gap-4">
                  {isSignedIn ? (
                    <UserButton />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center font-bold text-lg">
                      G
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold">
                      {userName || "Guest User"}
                    </h3>
                    <p className="text-xs text-[var(--muted)]">
                      {userEmail || "Local Browser Storage Mode"}
                    </p>
                  </div>
                </div>

                {!isSignedIn && (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/sign-in"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--line)] text-xs font-semibold hover:bg-[var(--panel2)]"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </Link>
                    <Link
                      href="/sign-up"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Sign Up & Sync</span>
                    </Link>
                  </div>
                )}
              </div>

              {/* Workspace Stats */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)] mb-3">
                  Workspace Overview
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Total Notes", value: totalDocs },
                    { label: "Pinned", value: pinnedCount },
                    { label: "Favorites", value: favoritesCount },
                    { label: "Folders", value: folders.length },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="p-4 rounded-2xl bg-[var(--panel2)] border border-[var(--line)]"
                    >
                      <div className="text-2xl font-extrabold">{stat.value}</div>
                      <div className="text-[11px] text-[var(--muted)] font-medium mt-0.5">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Theme Toggle */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-[var(--panel2)] border border-[var(--line)]">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-[var(--accent)]" />
                  <div>
                    <div className="text-xs font-bold">Quick Mode Toggle</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      Switch instantly between Light and Dark mode
                    </div>
                  </div>
                </div>
                <button
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      <span>Light Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>Dark Mode</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {tab === "appearance" && (
            <div className="space-y-7">
              {/* Design System Switcher */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)] mb-3">
                  Design System (Whole Workspace)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DESIGN_PRESETS.map((d) => {
                    const active = designPreset === d.id;
                    return (
                      <button
                        key={d.id}
                        onClick={() => setDesignPreset(d.id)}
                        className={`p-4 rounded-2xl border text-left transition ${
                          active
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                            : "border-[var(--line)] hover:border-[var(--line-strong)]"
                        }`}
                        style={{ background: d.bg, color: d.text }}
                      >
                        <div
                          className="rounded-xl border p-3 mb-3 flex items-center justify-between gap-3"
                          style={{
                            background: d.panel,
                            borderColor: "rgba(128,128,128,0.22)",
                          }}
                        >
                          <span
                            className="text-xl font-bold leading-none"
                            style={{ fontFamily: d.fontSample }}
                          >
                            Aa
                          </span>
                          <span
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white"
                            style={{ background: d.accent }}
                          >
                            + New Note
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-bold">{d.name}</div>
                          {active && (
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                              style={{ background: d.accent }}
                            >
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] opacity-75 mt-0.5">
                          {d.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 Modern Themes */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)] mb-3">
                  Theme (2 Light • 3 Dark)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {THEME_PRESETS.map((t) => {
                    const active = themePreset === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setThemePreset(t.id)}
                        className={`p-3.5 rounded-2xl border text-left transition ${active
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                            : "border-[var(--line)] hover:border-[var(--line-strong)]"
                          }`}
                        style={{ background: t.bg, color: t.text }}
                      >
                        <div
                          className="h-10 rounded-xl border mb-2.5 flex items-center px-2.5 gap-1.5"
                          style={{
                            background: t.panel,
                            borderColor: "rgba(128,128,128,0.25)",
                          }}
                        >
                          <span className="w-2 h-2 rounded-full bg-current opacity-60" />
                          <span className="h-1.5 w-10 rounded bg-current opacity-30" />
                        </div>
                        <div className="text-xs font-bold">{t.name}</div>
                        <div className="text-[10px] opacity-70 capitalize">
                          {t.mode}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Palettes */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)] mb-3">
                  Accent Color Palette
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {ACCENT_PALETTES.map((p) => {
                    const active = accentId === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setAccentId(p.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${active
                            ? "border-[var(--accent)] bg-[var(--accent-light)] text-[var(--text)]"
                            : "border-[var(--line)] bg-[var(--panel2)] hover:border-[var(--line-strong)]"
                          }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ background: p.hex }}
                        />
                        <span>{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modern Fonts */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)] mb-3 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" />
                  <span>Typography</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FONT_PRESETS.map((f) => {
                    const active = fontPreset === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setFontPreset(f.id)}
                        style={{ fontFamily: f.css }}
                        className={`p-3.5 rounded-2xl border text-left transition ${active
                            ? "border-[var(--accent)] bg-[var(--accent-light)]"
                            : "border-[var(--line)] bg-[var(--panel2)] hover:border-[var(--line-strong)]"
                          }`}
                      >
                        <div className="text-xs font-bold">{f.name}</div>
                        <div className="text-[11px] text-[var(--muted)] mt-0.5">
                          {f.sample}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Size */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)] mb-3">
                  Global Font Size
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {FONT_SIZE_PRESETS.map((sz) => {
                    const active = fontSizePreset === sz.id;
                    return (
                      <button
                        key={sz.id}
                        onClick={() => setFontSizePreset(sz.id)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${active
                            ? "border-[var(--accent)] bg-[var(--accent-light)] text-[var(--text)]"
                            : "border-[var(--line)] bg-[var(--panel2)] hover:border-[var(--line-strong)]"
                          }`}
                      >
                        {sz.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "folders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]">
                  <FolderCog className="w-4 h-4 text-[var(--accent)]" />
                  <span>
                    Create, customize icons/colors, rename, or delete folders
                  </span>
                </div>
                <button
                  onClick={onOpenCreateFolder}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Folder</span>
                </button>
              </div>
              {folders.length === 0 ? (
                <p className="text-xs text-[var(--muted)] py-8 text-center border border-dashed border-[var(--line)] rounded-2xl">
                  No folders created yet.
                </p>
              ) : (
                <div className="grid gap-2.5">
                  {folders.map((folder) => {
                    const { color, iconId } = parseFolderStyle(folder.color);
                    const FolderIcon = getFolderIconComponent(iconId);
                    return (
                      <div
                        key={folder.id}
                        className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-[var(--panel2)] border border-[var(--line)]"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-xl grid place-items-center bg-[var(--panel)] border border-[var(--line)]"
                            style={{ color }}
                          >
                            <FolderIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold">{folder.name}</div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {folder._count?.documents ?? 0} documents
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setEditingFolder(folder)}
                            className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel3)]"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => onRequestDeleteFolder(folder)}
                            className="p-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--danger)] hover:bg-[var(--panel3)]"
                            title="Delete folder"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "data" && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-[var(--panel2)] border border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold">Export Full Library Backup</h4>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    Download all your notes, pages, sheets, and slides as a JSON file.
                  </p>
                </div>
                <button
                  onClick={onExportBackup}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Backup</span>
                </button>
              </div>

              <div className="p-5 rounded-2xl bg-[var(--panel2)] border border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold">Import JSON Backup</h4>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    Restore notes from a Paperstack JSON backup file.
                  </p>
                </div>
                <button
                  onClick={onImportBackup}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] text-xs font-semibold hover:bg-[var(--panel3)] shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import Backup</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <EditFolderModal
        folder={editingFolder}
        onClose={() => setEditingFolder(null)}
        onSave={onUpdateFolder}
      />
    </div>
  );
}
