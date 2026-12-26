"use client";

import React, { useEffect, useState } from "react";
import { X, FolderPlus, FolderCog, Trash2, Loader2 } from "lucide-react";
import { DocumentItem, FolderItem } from "@/types/paperstack";
import {
  FOLDER_COLORS,
  FOLDER_ICONS,
  parseFolderStyle,
  serializeFolderStyle,
} from "@/lib/folderMeta";

interface CreateFolderModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, colorStyle: string) => Promise<void>;
}

export function CreateFolderModal({
  open,
  onClose,
  onCreate,
}: CreateFolderModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(FOLDER_COLORS[0]);
  const [iconId, setIconId] = useState("folder");
  const [iconQuery, setIconQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const filteredIcons = FOLDER_ICONS.filter((i) =>
    i.label.toLowerCase().includes(iconQuery.trim().toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onCreate(trimmed, serializeFolderStyle(color, iconId));
      setName("");
      setColor(FOLDER_COLORS[0]);
      setIconId("folder");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-[460px] bg-[var(--panel)] border border-[var(--line)] rounded-[20px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[var(--accent)]" />
            <strong className="text-base font-bold">New Folder</strong>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid gap-1.5">
            <label className="text-xs font-bold text-[var(--muted)]">
              Folder Name
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Architecture, Study Notes, Work…"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--muted)]">
                Folder Icon ({FOLDER_ICONS.length} available)
              </label>
              <input
                value={iconQuery}
                onChange={(e) => setIconQuery(e.target.value)}
                placeholder="Search icons…"
                className="w-36 px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-[11px] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="grid grid-cols-6 gap-1.5 max-h-44 overflow-y-auto subtle-scrollbar pr-1">
              {filteredIcons.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => setIconId(id)}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-[10px] font-semibold transition ${
                    iconId === id
                      ? "border-[var(--accent)] bg-[var(--accent-light)] text-[var(--text)]"
                      : "border-[var(--line)] bg-[var(--panel2)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                  <span className="truncate max-w-full">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-bold text-[var(--muted)]">
              Color Tag
            </label>
            <div className="flex items-center gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition ${
                    color === c ? "ring-2 ring-offset-2 ring-[var(--text)]" : ""
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--panel2)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? "Creating…" : "Create Folder"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditFolderModalProps {
  folder: FolderItem | null;
  onClose: () => void;
  onSave: (id: string, name: string, colorStyle: string) => Promise<void>;
}

export function EditFolderModal({
  folder,
  onClose,
  onSave,
}: EditFolderModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(FOLDER_COLORS[0]);
  const [iconId, setIconId] = useState("folder");
  const [iconQuery, setIconQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (folder) {
      setName(folder.name);
      const parsed = parseFolderStyle(folder.color);
      setColor(parsed.color);
      setIconId(parsed.iconId);
      setIconQuery("");
    }
  }, [folder]);

  if (!folder) return null;

  const filteredIcons = FOLDER_ICONS.filter((i) =>
    i.label.toLowerCase().includes(iconQuery.trim().toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onSave(folder.id, trimmed, serializeFolderStyle(color, iconId));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-[460px] bg-[var(--panel)] border border-[var(--line)] rounded-[20px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2">
            <FolderCog className="w-4 h-4 text-[var(--accent)]" />
            <strong className="text-base font-bold">Edit Folder</strong>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid gap-1.5">
            <label className="text-xs font-bold text-[var(--muted)]">
              Folder Name
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Folder name…"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--muted)]">
                Folder Icon ({FOLDER_ICONS.length} available)
              </label>
              <input
                value={iconQuery}
                onChange={(e) => setIconQuery(e.target.value)}
                placeholder="Search icons…"
                className="w-36 px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-[11px] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="grid grid-cols-6 gap-1.5 max-h-44 overflow-y-auto subtle-scrollbar pr-1">
              {filteredIcons.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => setIconId(id)}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-[10px] font-semibold transition ${
                    iconId === id
                      ? "border-[var(--accent)] bg-[var(--accent-light)] text-[var(--text)]"
                      : "border-[var(--line)] bg-[var(--panel2)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                  <span className="truncate max-w-full">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-bold text-[var(--muted)]">
              Color Tag
            </label>
            <div className="flex items-center gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition ${
                    color === c ? "ring-2 ring-offset-2 ring-[var(--text)]" : ""
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--panel2)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? "Saving…" : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteFolderModalProps {
  folder: FolderItem | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: (deleteDocs: boolean) => Promise<void>;
}

export function DeleteFolderModal({
  folder,
  deleting,
  onClose,
  onConfirm,
}: DeleteFolderModalProps) {
  const [deleteDocs, setDeleteDocs] = useState(false);

  if (!folder) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-[440px] bg-[var(--panel)] border border-[var(--line)] rounded-[20px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <Trash2 className="w-4 h-4" />
            <strong className="text-base font-bold text-[var(--text)]">
              Delete Folder
            </strong>
          </div>
          <button
            onClick={onClose}
            disabled={deleting}
            className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 text-sm leading-relaxed space-y-4">
          <p>
            Are you sure you want to delete{" "}
            <strong>&ldquo;{folder.name}&rdquo;</strong>?
          </p>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--panel2)] border border-[var(--line)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={deleteDocs}
              onChange={(e) => setDeleteDocs(e.target.checked)}
              className="mt-0.5 accent-[var(--danger)]"
            />
            <div className="text-xs leading-relaxed">
              <div className="font-bold text-[var(--text)]">
                Also permanently delete all notes inside this folder
              </div>
              <div className="text-[var(--muted)]">
                {deleteDocs
                  ? "Warning: All notes and uploaded images in this folder will be permanently deleted."
                  : "Unchecked: Only the folder is removed; notes remain safely in All Notes."}
              </div>
            </div>
          </label>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="px-4 py-2 rounded-xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--panel2)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onConfirm(deleteDocs)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--danger)] text-white text-sm font-semibold disabled:opacity-60"
          >
            {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{deleting ? "Deleting…" : "Delete Folder"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface DeleteDocModalProps {
  doc: DocumentItem | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteDocModal({
  doc,
  deleting,
  onClose,
  onConfirm,
}: DeleteDocModalProps) {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-[420px] bg-[var(--panel)] border border-[var(--line)] rounded-[20px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <Trash2 className="w-4 h-4" />
            <strong className="text-base font-bold text-[var(--text)]">
              Delete Document
            </strong>
          </div>
          <button
            onClick={onClose}
            disabled={deleting}
            className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 text-sm leading-relaxed space-y-2">
          <p>
            Are you sure you want to permanently delete{" "}
            <strong>&ldquo;{doc.title || "Untitled"}&rdquo;</strong>?
          </p>
          <p className="text-xs text-[var(--muted)]">
            This action cannot be undone.
          </p>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="px-4 py-2 rounded-xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--panel2)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--danger)] text-white text-sm font-semibold disabled:opacity-60"
          >
            {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{deleting ? "Deleting…" : "Delete Document"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
