"use client";

import React, { useEffect, useState } from "react";
import CodeMirror, { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { EditorView, keymap } from "@codemirror/view";
import { Extension } from "@codemirror/state";
import { languages } from "@codemirror/language-data";
import {
  copyLineDown,
  copyLineUp,
  deleteLine,
  indentLess,
  indentMore,
  indentWithTab,
  insertBlankLine,
  moveLineDown,
  moveLineUp,
  toggleBlockComment,
  toggleComment,
} from "@codemirror/commands";
import {
  gotoLine,
  openSearchPanel,
  search,
  selectNextOccurrence,
  selectSelectionMatches,
} from "@codemirror/search";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  WrapText,
  Copy,
  Check,
  Minus,
  Plus,
  Code2,
  Search,
  Keyboard,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { normalizeLangForCodeMirror } from "@/lib/codeLang";

interface CodeEditorProps {
  value: string;
  language: string;
  onChange: (val: string) => void;
  onLanguageChange?: (lang: string) => void;
  editorRef?: React.RefObject<ReactCodeMirrorRef | null>;
  onScrollRatio?: (ratio: number) => void;
  compact?: boolean;
}

const LANG_OPTIONS = [
  { id: "markdown", label: "Markdown" },
  { id: "html", label: "HTML" },
  { id: "tsx", label: "TSX (React TS)" },
  { id: "jsx", label: "JSX (React JS)" },
  { id: "typescript", label: "TypeScript" },
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
  { id: "sql", label: "SQL" },
  { id: "json", label: "JSON" },
  { id: "css", label: "CSS" },
  { id: "java", label: "Java" },
  { id: "cpp", label: "C++" },
  { id: "c", label: "C" },
  { id: "go", label: "Go" },
  { id: "rust", label: "Rust" },
  { id: "shell", label: "Bash / Shell" },
  { id: "yaml", label: "YAML" },
  { id: "xml", label: "XML" },
];

export function CodeEditor({
  value,
  language,
  onChange,
  onLanguageChange,
  editorRef,
  onScrollRatio,
  compact = false,
}: CodeEditorProps) {
  const { theme } = useTheme();
  const internalRef = React.useRef<ReactCodeMirrorRef | null>(null);
  const activeRef = editorRef ?? internalRef;

  const [selectedLang, setSelectedLang] = useState(
    normalizeLangForCodeMirror(language)
  );
  const [langExtension, setLangExtension] = useState<Extension[]>([]);
  const [wordWrap, setWordWrap] = useState(true);
  const [fontSize, setFontSize] = useState(13);
  const [copied, setCopied] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);

  // Sync whenever parent detects/changes the language (e.g. opening a Python/SQL/TS note)
  useEffect(() => {
    setSelectedLang(normalizeLangForCodeMirror(language));
  }, [language]);

  // Dynamically load any of 100+ CodeMirror language modes via @codemirror/language-data
  useEffect(() => {
    let cancelled = false;
    const match = languages.find(
      (l) =>
        l.name.toLowerCase() === selectedLang ||
        l.alias.some((a) => a.toLowerCase() === selectedLang)
    );
    if (!match) {
      setLangExtension([]);
      return;
    }
    void match.load().then((support) => {
      if (!cancelled) setLangExtension([support]);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedLang]);

  const scrollExtension = onScrollRatio
    ? EditorView.domEventHandlers({
        scroll(_e, view) {
          const scroller = view.scrollDOM;
          const max = scroller.scrollHeight - scroller.clientHeight;
          if (max > 0) {
            onScrollRatio(scroller.scrollTop / max);
          }
        },
      })
    : [];

  const vscodeKeymap = keymap.of([
    indentWithTab,
    { key: "Mod-/", run: toggleComment },
    { key: "Shift-Alt-a", run: toggleBlockComment },
    { key: "Alt-ArrowUp", run: moveLineUp },
    { key: "Alt-ArrowDown", run: moveLineDown },
    { key: "Shift-Alt-ArrowUp", run: copyLineUp },
    { key: "Shift-Alt-ArrowDown", run: copyLineDown },
    { key: "Mod-Shift-k", run: deleteLine },
    { key: "Mod-d", run: selectNextOccurrence },
    { key: "Mod-Shift-l", run: selectSelectionMatches },
    { key: "Mod-g", run: gotoLine },
    { key: "Mod-h", run: openSearchPanel },
    { key: "Mod-Enter", run: insertBlankLine },
    { key: "Mod-]", run: indentMore },
    { key: "Mod-[", run: indentLess },
  ]);

  const extensions: Extension[] = [
    ...langExtension,
    search({ top: true }),
    vscodeKeymap,
    ...(wordWrap ? [EditorView.lineWrapping] : []),
    EditorView.theme({
      "&": { fontSize: `${fontSize}px`, height: "100%" },
      ".cm-scroller": { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" },
    }),
    scrollExtension,
  ];

  const handleOpenFind = () => {
    const view = activeRef.current?.view;
    if (view) {
      openSearchPanel(view);
      view.focus();
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--panel)] overflow-hidden">
      {/* Compact IDE Toolbar */}
      {!compact && (
        <div className="h-[36px] shrink-0 px-3 border-b border-[var(--line)] bg-[var(--panel2)]/45 flex items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
          <div className="flex items-center gap-2 min-w-0">
            <Code2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <select
              value={selectedLang}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedLang(next);
                onLanguageChange?.(next === "shell" ? "bash" : next);
              }}
              title="Syntax Language (100+ supported)"
              className="bg-transparent outline-none font-semibold text-[var(--text)] text-[11px]"
            >
              {LANG_OPTIONS.map((opt) => (
                <option
                  key={opt.id}
                  value={opt.id}
                  className="bg-[var(--panel)] text-[var(--text)]"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleOpenFind}
              title="Find & Replace (Ctrl+F / Ctrl+H)"
              className="px-1.5 py-0.5 rounded inline-flex items-center gap-1 hover:bg-[var(--panel2)] hover:text-[var(--text)] transition"
            >
              <Search className="w-3 h-3" />
              <span className="hidden sm:inline">Find</span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setKeysOpen((v) => !v)}
                title="VS Code Keyboard Shortcuts"
                className={`px-1.5 py-0.5 rounded inline-flex items-center gap-1 transition ${
                  keysOpen
                    ? "bg-[var(--accent-light)] text-[var(--accent)]"
                    : "hover:bg-[var(--panel2)] hover:text-[var(--text)]"
                }`}
              >
                <Keyboard className="w-3 h-3" />
                <span className="hidden sm:inline">Keys</span>
              </button>
              {keysOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-2.5 z-50 text-[11px] space-y-1">
                  <div className="font-bold text-[var(--text)] pb-1 border-b border-[var(--line)] mb-1">
                    VS Code Shortcuts
                  </div>
                  {[
                    ["Ctrl/⌘ + F / H", "Find & Replace"],
                    ["Ctrl/⌘ + /", "Toggle Comment"],
                    ["Shift+Alt+A", "Block Comment"],
                    ["Alt + ↑ / ↓", "Move Line"],
                    ["Shift+Alt+↑/↓", "Duplicate Line"],
                    ["Ctrl/⌘ + Shift+K", "Delete Line"],
                    ["Ctrl/⌘ + D", "Multi-cursor Next"],
                    ["Ctrl/⌘ + Shift+L", "Select All Matches"],
                    ["Ctrl/⌘ + G", "Go to Line"],
                    ["Ctrl/⌘ + [ / ]", "Outdent / Indent"],
                  ].map(([k, desc]) => (
                    <div key={k} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--muted)]">{desc}</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel2)] border border-[var(--line)] font-mono text-[10px] text-[var(--text)]">
                        {k}
                      </kbd>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setWordWrap((v) => !v)}
              title={wordWrap ? "Disable word wrap" : "Enable word wrap"}
              className={`px-1.5 py-0.5 rounded inline-flex items-center gap-1 transition ${
                wordWrap
                  ? "bg-[var(--accent-light)] text-[var(--accent)] font-semibold"
                  : "hover:bg-[var(--panel2)]"
              }`}
            >
              <WrapText className="w-3 h-3" />
              <span className="hidden sm:inline">Wrap</span>
            </button>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(11, s - 1))}
              title="Decrease font size"
              className="p-1 rounded hover:bg-[var(--panel2)]"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-mono text-[10px] w-7 text-center">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(20, s + 1))}
              title="Increase font size"
              className="p-1 rounded hover:bg-[var(--panel2)]"
            >
              <Plus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(value);
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              }}
              title="Copy code"
              className="p-1 rounded hover:bg-[var(--panel2)] ml-0.5"
            >
              {copied ? (
                <Check className="w-3 h-3 text-emerald-500" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-hidden">
        <CodeMirror
          ref={activeRef}
          value={value}
          height="100%"
          theme={theme === "dark" ? oneDark : "light"}
          extensions={extensions}
          onChange={onChange}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightActiveLine: true,
            foldGutter: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            searchKeymap: true,
            indentOnInput: true,
            tabSize: 2,
          }}
          className="h-full"
        />
      </div>
    </div>
  );
}
