"use client";

import React, { useEffect, useRef } from "react";
import { Tldraw, Editor, getSnapshot, loadSnapshot } from "tldraw";
import "tldraw/tldraw.css";
import { useTheme } from "./ThemeProvider";

interface TldrawCanvasProps {
  value: string;
  readOnly?: boolean;
  onChange?: (snapshotJson: string) => void;
}

export default function TldrawCanvas({
  value,
  readOnly = false,
  onChange,
}: TldrawCanvasProps) {
  const { theme } = useTheme();
  const editorRef = useRef<Editor | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.user.updateUserPreferences({
        colorScheme: theme,
      });
    }
  }, [theme]);

  const handleMount = (editor: Editor) => {
    editorRef.current = editor;
    editor.user.updateUserPreferences({ colorScheme: theme });
    editor.updateInstanceState({ isReadonly: readOnly });

    if (value && value.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(value);
        loadSnapshot(editor.store, parsed);
      } catch {
        // Ignore invalid initial snapshot
      }
    }

    if (readOnly || !onChange) return;

    const unlisten = editor.store.listen(
      () => {
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          const snapshot = getSnapshot(editor.store);
          onChange(JSON.stringify(snapshot));
        }, 550);
      },
      { scope: "document", source: "user" }
    );

    return () => {
      unlisten();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  };

  return (
    <div className="w-full h-full min-h-[460px] relative">
      <Tldraw
        licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY}
        onMount={handleMount}
        hideUi={readOnly}
      />
    </div>
  );
}
