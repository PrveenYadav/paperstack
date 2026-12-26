"use client";

import React from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown as markdownLang } from "@codemirror/lang-markdown";
import { html as htmlLang } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";
import { useTheme } from "./ThemeProvider";

interface CodeEditorProps {
  value: string;
  language: "MARKDOWN" | "HTML";
  onChange: (val: string) => void;
}

export function CodeEditor({ value, language, onChange }: CodeEditorProps) {
  const { theme } = useTheme();
  const extensions = [
    language === "HTML" ? htmlLang() : markdownLang(),
  ];

  return (
    <div className="flex-1 min-h-0 overflow-auto bg-[var(--panel)]">
      <CodeMirror
        value={value}
        height="100%"
        theme={theme === "dark" ? oneDark : "light"}
        extensions={extensions}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          foldGutter: true,
          autocompletion: true,
          searchKeymap: true,
        }}
        className="h-full text-[13px]"
      />
    </div>
  );
}
