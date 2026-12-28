"use client";

import React, { useMemo, useRef } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import { useTheme } from "./ThemeProvider";

interface ExcalidrawCanvasProps {
  value: string;
  readOnly?: boolean;
  onChange?: (snapshotJson: string) => void;
}

export default function ExcalidrawCanvas({
  value,
  readOnly = false,
  onChange,
}: ExcalidrawCanvasProps) {
  const { theme } = useTheme();
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSerializedRef = useRef<string>(value || "");

  const initialData = useMemo(() => {
    if (!value || !value.trim().startsWith("{")) {
      return { elements: [] };
    }
    try {
      const parsed = JSON.parse(value);
      const elements = Array.isArray(parsed.elements) ? parsed.elements : [];
      const appState =
        parsed.appState && typeof parsed.appState === "object"
          ? {
              viewBackgroundColor: parsed.appState.viewBackgroundColor,
              gridSize: parsed.appState.gridSize,
            }
          : undefined;
      const files =
        parsed.files && typeof parsed.files === "object"
          ? parsed.files
          : undefined;
      return { elements, appState, files };
    } catch {
      return { elements: [] };
    }
    // Only parse initial snapshot once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (
    elements: readonly unknown[],
    appState: { viewBackgroundColor?: string; gridSize?: number | null },
    files: Record<string, unknown>
  ) => {
    if (readOnly || !onChange) return;

    const payload = JSON.stringify({
      engine: "excalidraw",
      elements,
      appState: {
        viewBackgroundColor: appState.viewBackgroundColor,
        gridSize: appState.gridSize,
      },
      files,
    });

    if (payload === lastSerializedRef.current) return;
    lastSerializedRef.current = payload;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      onChange(payload);
    }, 550);
  };

  return (
    <div className="w-full h-full min-h-[460px] relative">
      <Excalidraw
        initialData={initialData}
        theme={theme === "dark" ? "dark" : "light"}
        viewModeEnabled={readOnly}
        onChange={handleChange}
      />
    </div>
  );
}
