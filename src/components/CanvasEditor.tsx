"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const MiroBoard = dynamic(() => import("./MiroBoard"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[460px] flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
      <span>Loading Miro board…</span>
    </div>
  ),
});

const ExcalidrawCanvas = dynamic(() => import("./ExcalidrawCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[460px] flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
      <span>Loading Excalidraw canvas…</span>
    </div>
  ),
});

const TldrawCanvas = dynamic(() => import("./TldrawCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[460px] flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
      <span>Loading tldraw canvas…</span>
    </div>
  ),
});

export function detectCanvasEngine(value: string): "miro" | "excalidraw" | "tldraw" {
  if (!value || !value.trim().startsWith("{")) {
    return "excalidraw";
  }
  try {
    const parsed = JSON.parse(value);
    if (parsed.engine === "miro") return "miro";
    if (parsed.engine === "tldraw") return "tldraw";
    if (parsed.engine === "excalidraw" || Array.isArray(parsed.elements)) {
      return "excalidraw";
    }
    if (parsed.store || parsed.schema || parsed.document?.store) {
      return "tldraw";
    }
  } catch {
    // fallback
  }
  return "excalidraw";
}

interface CanvasEditorProps {
  value: string;
  readOnly?: boolean;
  onChange?: (snapshotJson: string) => void;
}

export default function CanvasEditor({
  value,
  readOnly = false,
  onChange,
}: CanvasEditorProps) {
  const engine = detectCanvasEngine(value);

  if (engine === "miro") {
    return <MiroBoard value={value} readOnly={readOnly} onChange={onChange} />;
  }

  if (engine === "tldraw") {
    return <TldrawCanvas value={value} readOnly={readOnly} onChange={onChange} />;
  }

  return <ExcalidrawCanvas value={value} readOnly={readOnly} onChange={onChange} />;
}
