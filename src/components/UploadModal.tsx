"use client";

import React, { useRef, useState } from "react";
import { X, UploadCloud, FileText, Loader2, CheckCircle2 } from "lucide-react";

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onUploadFiles: (files: FileList) => Promise<void>;
}

export function UploadModal({
  open,
  onClose,
  onUploadFiles,
}: UploadModalProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickedNames, setPickedNames] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPickedNames(Array.from(files).map((f) => f.name));
    setUploading(true);
    try {
      await onUploadFiles(files);
      onClose();
      setPickedNames([]);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-[560px] bg-[var(--panel)] border border-[var(--line)] rounded-[22px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-[var(--accent)]" />
            <strong className="text-base font-bold">Upload Files & Media</strong>
          </div>
          <button
            onClick={onClose}
            disabled={uploading}
            className="w-8 h-8 rounded-lg grid place-items-center border border-[var(--line)] hover:bg-[var(--panel2)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              processFiles(e.dataTransfer.files);
            }}
            onClick={() => !uploading && inputRef.current?.click()}
            className={`flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition ${
              dragging
                ? "border-[var(--accent)] bg-[var(--accent-light)]"
                : "border-[var(--line-strong)] bg-[var(--panel2)]/50 hover:border-[var(--accent)]"
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
                <p className="text-sm font-semibold">
                  Uploading {pickedNames.length} file(s)…
                </p>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-2xl bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold">
                    Drag & drop files here, or click to browse
                  </p>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Supports Markdown, HTML, Word (.doc/.docx), Slides (.ppt/.pptx),
                    Sheets (.csv/.xls/.xlsx), PDF, and Images
                  </p>
                </div>
              </>
            )}
          </div>

          {pickedNames.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto subtle-scrollbar">
              {pickedNames.map((name) => (
                <div
                  key={name}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--panel2)] text-xs"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FileText className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate">{name}</span>
                  </span>
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--muted)]" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".md,.markdown,.html,.htm,.txt,.csv,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*"
          className="hidden"
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
