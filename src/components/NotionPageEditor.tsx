"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Lightbulb,
  Video,
  Bookmark,
  Code2,
  CheckSquare,
  Square,
  Image as ImageIcon,
  Table2,
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Minus,
  FolderOpen,
  ExternalLink,
  Loader2,
  GripVertical,
  Copy,
  Check,
  RefreshCw,
} from "lucide-react";
import { uploadImageWithImageKit } from "@/lib/imagekit";

export type BlockType =
  | "h1"
  | "h2"
  | "h3"
  | "heading"
  | "text"
  | "bullet"
  | "numbered"
  | "quote"
  | "divider"
  | "callout"
  | "toggle"
  | "todo"
  | "code"
  | "youtube"
  | "bookmark"
  | "image"
  | "table";

export interface PageBlock {
  id: string;
  type: BlockType;
  text?: string;
  checked?: boolean;
  open?: boolean;
  emoji?: string;
  language?: string;
  url?: string;
  title?: string;
  rows?: string[][];
  children?: PageBlock[];
}

function makeBlockId() {
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

export function parsePageBlocks(raw: string): PageBlock[] {
  if (!raw || !raw.trim()) {
    return [
      { id: makeBlockId(), type: "h1", text: "Untitled Page" },
      {
        id: makeBlockId(),
        type: "callout",
        emoji: "💡",
        text: "Type / for commands, press Enter for a new block, or use Markdown shortcuts (# , - , [] , > , ---).",
      },
      {
        id: makeBlockId(),
        type: "toggle",
        text: "Collapsible Toggle (click to expand/collapse)",
        open: true,
        children: [
          {
            id: makeBlockId(),
            type: "text",
            text: "You can nest toggles, checklists, lists, and syntax-highlighted code blocks inside any toggle!",
          },
          {
            id: makeBlockId(),
            type: "todo",
            text: "Try pressing Enter to add a new block",
            checked: false,
          },
        ],
      },
    ];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // fallback: wrap plain text
  }
  return [{ id: makeBlockId(), type: "text", text: raw }];
}

/** Converts Markdown text (e.g. from Gemini AI) into structured Notion PageBlocks. */
export function markdownToPageBlocks(md: string): PageBlock[] {
  const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
  const result: PageBlock[] = [];
  let inCode = false;
  let codeLang = "typescript";
  let codeBuf: string[] = [];

  for (const line of lines) {
    const trim = line.trim();
    if (trim.startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeLang = trim.slice(3).trim() || "typescript";
        codeBuf = [];
      } else {
        inCode = false;
        result.push({
          id: makeBlockId(),
          type: "code",
          language: codeLang,
          text: codeBuf.join("\n"),
        });
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }
    if (!trim) continue;
    if (trim === "---" || trim === "***") {
      result.push({ id: makeBlockId(), type: "divider" });
    } else if (trim.startsWith("### ")) {
      result.push({ id: makeBlockId(), type: "h3", text: trim.slice(4) });
    } else if (trim.startsWith("## ")) {
      result.push({ id: makeBlockId(), type: "h2", text: trim.slice(3) });
    } else if (trim.startsWith("# ")) {
      result.push({ id: makeBlockId(), type: "h1", text: trim.slice(2) });
    } else if (/^[-*]\s+\[[ xX]\]\s+/.test(trim)) {
      const checked = /^[-*]\s+\[[xX]\]/.test(trim);
      const text = trim.replace(/^[-*]\s+\[[ xX]\]\s+/, "");
      result.push({ id: makeBlockId(), type: "todo", text, checked });
    } else if (/^[-*]\s+/.test(trim)) {
      result.push({ id: makeBlockId(), type: "bullet", text: trim.slice(2) });
    } else if (/^\d+\.\s+/.test(trim)) {
      result.push({
        id: makeBlockId(),
        type: "numbered",
        text: trim.replace(/^\d+\.\s+/, ""),
      });
    } else if (trim.startsWith("> ")) {
      result.push({ id: makeBlockId(), type: "quote", text: trim.slice(2) });
    } else {
      result.push({ id: makeBlockId(), type: "text", text: trim });
    }
  }

  if (inCode && codeBuf.length > 0) {
    result.push({
      id: makeBlockId(),
      type: "code",
      language: codeLang,
      text: codeBuf.join("\n"),
    });
  }
  return result.length > 0 ? result : [{ id: makeBlockId(), type: "text", text: md }];
}

function createDefaultBlock(type: BlockType): PageBlock {
  switch (type) {
    case "h1":
      return { id: makeBlockId(), type, text: "" };
    case "h2":
    case "heading":
      return { id: makeBlockId(), type, text: "" };
    case "h3":
      return { id: makeBlockId(), type, text: "" };
    case "bullet":
      return { id: makeBlockId(), type, text: "" };
    case "numbered":
      return { id: makeBlockId(), type, text: "" };
    case "quote":
      return { id: makeBlockId(), type, text: "" };
    case "divider":
      return { id: makeBlockId(), type };
    case "callout":
      return { id: makeBlockId(), type, emoji: "💡", text: "" };
    case "toggle":
      return {
        id: makeBlockId(),
        type,
        text: "Toggle title",
        open: true,
        children: [{ id: makeBlockId(), type: "text", text: "" }],
      };
    case "todo":
      return { id: makeBlockId(), type, text: "", checked: false };
    case "code":
      return {
        id: makeBlockId(),
        type,
        language: "typescript",
        text: "// Code snippet\nconsole.log('Hello Paperstack');",
      };
    case "youtube":
      return { id: makeBlockId(), type, url: "" };
    case "bookmark":
      return {
        id: makeBlockId(),
        type,
        title: "Reference Link",
        url: "https://nextjs.org",
        text: "The React Framework for the Web",
      };
    case "image":
      return { id: makeBlockId(), type, url: "", text: "" };
    case "table":
      return {
        id: makeBlockId(),
        type,
        rows: [
          ["Column 1", "Column 2", "Column 3"],
          ["", "", ""],
        ],
      };
    default:
      return { id: makeBlockId(), type: "text", text: "" };
  }
}

const SLASH_COMMANDS: Array<{
  type: BlockType;
  label: string;
  desc: string;
  keywords: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "text", label: "Text", desc: "Plain paragraph", keywords: "paragraph p text", Icon: Type },
  { type: "h1", label: "Heading 1", desc: "Big section heading", keywords: "h1 title", Icon: Heading1 },
  { type: "h2", label: "Heading 2", desc: "Medium section heading", keywords: "h2 subtitle", Icon: Heading2 },
  { type: "h3", label: "Heading 3", desc: "Small section heading", keywords: "h3", Icon: Heading3 },
  { type: "bullet", label: "Bulleted list", desc: "Simple bullet list", keywords: "ul list bullet", Icon: List },
  { type: "numbered", label: "Numbered list", desc: "Auto-numbered list", keywords: "ol list number", Icon: ListOrdered },
  { type: "todo", label: "To-do list", desc: "Track tasks with checkboxes", keywords: "check task todo", Icon: CheckSquare },
  { type: "toggle", label: "Toggle list", desc: "Collapsible nested block", keywords: "collapse toggle accordion", Icon: FolderOpen },
  { type: "callout", label: "Callout", desc: "Highlight box with icon", keywords: "note alert callout", Icon: Lightbulb },
  { type: "quote", label: "Quote", desc: "Capture a quote", keywords: "blockquote quote", Icon: Quote },
  { type: "divider", label: "Divider", desc: "Visually divide blocks", keywords: "hr line divider", Icon: Minus },
  { type: "code", label: "Code", desc: "Syntax-highlighted code", keywords: "snippet code pre", Icon: Code2 },
  { type: "table", label: "Table", desc: "Simple inline table", keywords: "grid table", Icon: Table2 },
  { type: "image", label: "Image", desc: "Upload or embed image", keywords: "img photo image", Icon: ImageIcon },
  { type: "youtube", label: "YouTube", desc: "Embed a YouTube video", keywords: "video youtube", Icon: Video },
  { type: "bookmark", label: "Web Bookmark", desc: "Save a link card", keywords: "link url bookmark", Icon: Bookmark },
];

const TURN_INTO_TYPES: Array<{ type: BlockType; label: string }> = [
  { type: "text", label: "Text" },
  { type: "h1", label: "Heading 1" },
  { type: "h2", label: "Heading 2" },
  { type: "h3", label: "Heading 3" },
  { type: "bullet", label: "Bulleted list" },
  { type: "numbered", label: "Numbered list" },
  { type: "todo", label: "To-do" },
  { type: "quote", label: "Quote" },
  { type: "callout", label: "Callout" },
  { type: "code", label: "Code" },
];

const CALLOUT_EMOJIS = ["💡", "📌", "⚠️", "✅", "🔥", "📝"];

/** Lightweight One-Dark style syntax highlighter returning React spans. */
function highlightCodeLine(line: string, language: string): React.ReactNode {
  if (!line) return "\u00A0";

  const commentPrefix =
    language === "python" || language === "bash"
      ? "#"
      : language === "sql"
      ? "--"
      : "//";

  const tokenRegex = new RegExp(
    `(${commentPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.*$|` +
      `"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`|` +
      `\\b(?:const|let|var|function|return|import|export|from|default|async|await|if|else|for|while|switch|case|break|try|catch|finally|throw|new|class|extends|interface|type|enum|def|elif|pass|with|as|in|not|and|or|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|ON|GROUP|BY|ORDER|LIMIT|CREATE|TABLE|true|false|null|undefined|None|True|False)\\b|` +
      `\\b\\d+(?:\\.\\d+)?\\b|` +
      `\\b[A-Za-z_][A-Za-z0-9_]*(?=\\())`,
    "g"
  );

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let cls = "text-[#abb2bf]";
    if (token.startsWith(commentPrefix)) {
      cls = "text-[#6b7280] italic";
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith("`")
    ) {
      cls = "text-[#98c379]";
    } else if (/^\d/.test(token)) {
      cls = "text-[#d19a66]";
    } else if (
      /^(const|let|var|function|return|import|export|from|default|async|await|if|else|for|while|switch|case|break|try|catch|finally|throw|new|class|extends|interface|type|enum|def|elif|pass|with|as|in|not|and|or|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|ON|GROUP|BY|ORDER|LIMIT|CREATE|TABLE)$/.test(
        token
      )
    ) {
      cls = "text-[#c678dd]";
    } else if (/^(true|false|null|undefined|None|True|False)$/.test(token)) {
      cls = "text-[#d19a66]";
    } else {
      cls = "text-[#61afef]";
    }
    nodes.push(
      <span key={keyIdx++} className={cls}>
        {token}
      </span>
    );
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

function HighlightedCode({ code, language }: { code: string; language: string }) {
  const lines = (code || "").split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <div key={i}>{highlightCodeLine(line, language)}</div>
      ))}
    </>
  );
}

interface NotionPageEditorProps {
  value: string;
  readOnly?: boolean;
  onChange?: (json: string) => void;
}

export function NotionPageEditor({
  value,
  readOnly = false,
  onChange,
}: NotionPageEditorProps) {
  const blocks = useMemo(() => parsePageBlocks(value), [value]);
  const [uploadingBlockId, setUploadingBlockId] = useState<string | null>(null);
  const [menuBlockId, setMenuBlockId] = useState<string | null>(null);
  const [turnIntoOpen, setTurnIntoOpen] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [slashState, setSlashState] = useState<{
    blockId: string;
    query: string;
    activeIndex: number;
  } | null>(null);

  const inputRefs = useRef<Record<string, HTMLElement | null>>({});
  const pendingFocusIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocusIdRef.current) return;
    const id = pendingFocusIdRef.current;
    pendingFocusIdRef.current = null;
    const el = inputRefs.current[id];
    if (el && "focus" in el) {
      (el as HTMLInputElement | HTMLTextAreaElement).focus();
    }
  }, [blocks]);

  const commit = (next: PageBlock[]) => {
    onChange?.(JSON.stringify(next));
  };

  const focusBlock = (id: string) => {
    pendingFocusIdRef.current = id;
    requestAnimationFrame(() => {
      const el = inputRefs.current[id];
      if (el && "focus" in el) {
        (el as HTMLInputElement | HTMLTextAreaElement).focus();
        pendingFocusIdRef.current = null;
      }
    });
  };

  const flatIds = useMemo(() => {
    const ids: string[] = [];
    const walk = (list: PageBlock[]) => {
      for (const b of list) {
        ids.push(b.id);
        if (b.open && b.children) walk(b.children);
      }
    };
    walk(blocks);
    return ids;
  }, [blocks]);

  const todoStats = useMemo(() => {
    let total = 0;
    let done = 0;
    const walk = (list: PageBlock[]) => {
      for (const b of list) {
        if (b.type === "todo") {
          total++;
          if (b.checked) done++;
        }
        if (b.children) walk(b.children);
      }
    };
    walk(blocks);
    return { total, done };
  }, [blocks]);

  const updateBlockInList = (
    list: PageBlock[],
    id: string,
    updater: (b: PageBlock) => PageBlock
  ): PageBlock[] =>
    list.map((b) => {
      if (b.id === id) return updater(b);
      if (b.children) {
        return { ...b, children: updateBlockInList(b.children, id, updater) };
      }
      return b;
    });

  const insertAfterInList = (
    list: PageBlock[],
    targetId: string,
    newBlock: PageBlock
  ): PageBlock[] => {
    const idx = list.findIndex((b) => b.id === targetId);
    if (idx !== -1) {
      const copy = [...list];
      copy.splice(idx + 1, 0, newBlock);
      return copy;
    }
    return list.map((b) =>
      b.children
        ? { ...b, children: insertAfterInList(b.children, targetId, newBlock) }
        : b
    );
  };

  const duplicateBlockInList = (list: PageBlock[], id: string): PageBlock[] => {
    const idx = list.findIndex((b) => b.id === id);
    if (idx !== -1) {
      const orig = list[idx];
      const clone: PageBlock = {
        ...JSON.parse(JSON.stringify(orig)),
        id: makeBlockId(),
      };
      const copy = [...list];
      copy.splice(idx + 1, 0, clone);
      return copy;
    }
    return list.map((b) =>
      b.children
        ? { ...b, children: duplicateBlockInList(b.children, id) }
        : b
    );
  };

  const deleteBlockInList = (list: PageBlock[], id: string): PageBlock[] =>
    list
      .filter((b) => b.id !== id)
      .map((b) =>
        b.children ? { ...b, children: deleteBlockInList(b.children, id) } : b
      );

  const moveBlockInList = (
    list: PageBlock[],
    id: string,
    dir: -1 | 1
  ): PageBlock[] => {
    const idx = list.findIndex((b) => b.id === id);
    if (idx !== -1) {
      const target = idx + dir;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    }
    return list.map((b) =>
      b.children ? { ...b, children: moveBlockInList(b.children, id, dir) } : b
    );
  };

  const reorderTopLevel = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const fromIdx = blocks.findIndex((b) => b.id === fromId);
    const toIdx = blocks.findIndex((b) => b.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...blocks];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    commit(copy);
  };

  const addChildToToggle = (toggleId: string, childType: BlockType) => {
    const child = createDefaultBlock(childType);
    commit(
      updateBlockInList(blocks, toggleId, (b) => ({
        ...b,
        open: true,
        children: [...(b.children || []), child],
      }))
    );
    focusBlock(child.id);
  };

  const filteredSlashCommands = useMemo(() => {
    if (!slashState) return [];
    const q = slashState.query.trim().toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [slashState]);

  const applySlashCommand = (blockId: string, cmdType: BlockType) => {
    setSlashState(null);
    const fresh = createDefaultBlock(cmdType);
    commit(
      updateBlockInList(blocks, blockId, (b) => ({
        ...fresh,
        id: b.id,
        text:
          cmdType === "divider" ||
          cmdType === "table" ||
          cmdType === "youtube" ||
          cmdType === "image" ||
          cmdType === "bookmark" ||
          cmdType === "code"
            ? fresh.text
            : "",
      }))
    );
    focusBlock(blockId);
  };

  const handleTextChange = (block: PageBlock, nextText: string) => {
    if (block.type === "text") {
      const shortcuts: Array<[string, BlockType]> = [
        ["# ", "h1"],
        ["## ", "h2"],
        ["### ", "h3"],
        ["- ", "bullet"],
        ["* ", "bullet"],
        ["1. ", "numbered"],
        ["[] ", "todo"],
        ["[ ] ", "todo"],
        ["> ", "quote"],
        ["---", "divider"],
        ["```", "code"],
      ];
      for (const [prefix, targetType] of shortcuts) {
        if (nextText === prefix || nextText.startsWith(prefix)) {
          const rest = nextText.slice(prefix.length);
          const fresh = createDefaultBlock(targetType);
          commit(
            updateBlockInList(blocks, block.id, () => ({
              ...fresh,
              id: block.id,
              text:
                targetType === "divider"
                  ? undefined
                  : targetType === "code"
                  ? rest || fresh.text
                  : rest,
            }))
          );
          focusBlock(block.id);
          return;
        }
      }
    }

    if (nextText.startsWith("/")) {
      setSlashState({
        blockId: block.id,
        query: nextText.slice(1),
        activeIndex: 0,
      });
    } else if (slashState?.blockId === block.id) {
      setSlashState(null);
    }

    commit(
      updateBlockInList(blocks, block.id, (b) => ({
        ...b,
        text: nextText,
      }))
    );
  };

  const handleBlockKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    block: PageBlock
  ) => {
    if (e.nativeEvent.isComposing) return;

    // Cmd/Ctrl + D -> Duplicate block
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
      e.preventDefault();
      commit(duplicateBlockInList(blocks, block.id));
      return;
    }

    // Slash menu navigation
    if (slashState?.blockId === block.id && filteredSlashCommands.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashState((prev) =>
          prev
            ? {
                ...prev,
                activeIndex: (prev.activeIndex + 1) % filteredSlashCommands.length,
              }
            : null
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashState((prev) =>
          prev
            ? {
                ...prev,
                activeIndex:
                  (prev.activeIndex - 1 + filteredSlashCommands.length) %
                  filteredSlashCommands.length,
              }
            : null
        );
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const picked =
          filteredSlashCommands[slashState.activeIndex] || filteredSlashCommands[0];
        if (picked) applySlashCommand(block.id, picked.type);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setSlashState(null);
        return;
      }
    }

    // ArrowUp / ArrowDown between blocks
    const target = e.currentTarget;
    const atStart = (target.selectionStart ?? 0) === 0 && (target.selectionEnd ?? 0) === 0;
    const atEnd =
      (target.selectionStart ?? 0) === target.value.length &&
      (target.selectionEnd ?? 0) === target.value.length;

    if (e.key === "ArrowUp" && atStart && !target.value.includes("\n")) {
      const idx = flatIds.indexOf(block.id);
      if (idx > 0) {
        e.preventDefault();
        focusBlock(flatIds[idx - 1]);
        return;
      }
    }
    if (e.key === "ArrowDown" && atEnd && !target.value.includes("\n")) {
      const idx = flatIds.indexOf(block.id);
      if (idx !== -1 && idx < flatIds.length - 1) {
        e.preventDefault();
        focusBlock(flatIds[idx + 1]);
        return;
      }
    }

    // Enter -> new block below (Shift+Enter inserts newline)
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();

      if (block.type === "toggle") {
        addChildToToggle(block.id, "text");
        return;
      }

      const isListType =
        block.type === "bullet" ||
        block.type === "numbered" ||
        block.type === "todo";

      if (isListType && !(block.text || "").trim()) {
        commit(
          updateBlockInList(blocks, block.id, () => ({
            id: block.id,
            type: "text",
            text: "",
          }))
        );
        focusBlock(block.id);
        return;
      }

      const nextType: BlockType = isListType ? block.type : "text";
      const nextBlock = createDefaultBlock(nextType);
      commit(insertAfterInList(blocks, block.id, nextBlock));
      focusBlock(nextBlock.id);
      return;
    }

    // Backspace on empty block -> delete and focus previous
    if (e.key === "Backspace" && !(block.text || "")) {
      if (blocks.length <= 1 && blocks[0]?.id === block.id) return;
      e.preventDefault();
      const idx = flatIds.indexOf(block.id);
      const prevId = idx > 0 ? flatIds[idx - 1] : null;
      commit(deleteBlockInList(blocks, block.id));
      if (prevId) focusBlock(prevId);
    }
  };

  const renderBlock = (
    block: PageBlock,
    siblings: PageBlock[],
    index: number,
    depth = 0
  ): React.ReactNode => {
    const ytId =
      block.type === "youtube" ? extractYouTubeId(block.url || "") : null;

    let numberedIndex = 1;
    if (block.type === "numbered") {
      for (let i = index - 1; i >= 0; i--) {
        if (siblings[i].type === "numbered") numberedIndex++;
        else break;
      }
    }

    const isSlashOpen = slashState?.blockId === block.id;
    const isMenuOpen = menuBlockId === block.id;

    return (
      <div
        key={block.id}
        draggable={!readOnly && depth === 0}
        onDragStart={() => setDraggedId(block.id)}
        onDragOver={(e) => {
          if (!readOnly && depth === 0 && draggedId && draggedId !== block.id) {
            e.preventDefault();
          }
        }}
        onDrop={(e) => {
          if (!readOnly && depth === 0 && draggedId) {
            e.preventDefault();
            reorderTopLevel(draggedId, block.id);
            setDraggedId(null);
          }
        }}
        onDragEnd={() => setDraggedId(null)}
        className={`group relative flex items-start gap-1.5 rounded-lg py-0.5 transition ${
          draggedId === block.id ? "opacity-50" : ""
        }`}
      >
        {/* Left Notion Gutter (+ and ⋮⋮) */}
        {!readOnly && (
          <div className="relative flex items-center gap-0.5 pt-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = createDefaultBlock("text");
                commit(insertAfterInList(blocks, block.id, next));
                focusBlock(next.id);
              }}
              title="Add block below"
              className="p-1 rounded hover:bg-[var(--panel2)] text-[var(--muted)] hover:text-[var(--text)]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTurnIntoOpen(false);
                setMenuBlockId(isMenuOpen ? null : block.id);
              }}
              title="Block actions (drag to reorder)"
              className="p-1 rounded hover:bg-[var(--panel2)] text-[var(--muted)] hover:text-[var(--text)] cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>

            {isMenuOpen && (
              <div className="absolute left-0 top-7 w-48 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-xl p-1.5 z-40 text-xs">
                <button
                  type="button"
                  onClick={() => setTurnIntoOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-left font-semibold"
                >
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Turn into</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {turnIntoOpen && (
                  <div className="my-1 pl-2 border-l border-[var(--line)] grid gap-0.5 max-h-44 overflow-y-auto subtle-scrollbar">
                    {TURN_INTO_TYPES.map((t) => (
                      <button
                        key={t.type}
                        type="button"
                        onClick={() => {
                          commit(
                            updateBlockInList(blocks, block.id, (b) => ({
                              ...b,
                              type: t.type,
                            }))
                          );
                          setMenuBlockId(null);
                        }}
                        className="px-2 py-1 rounded-md hover:bg-[var(--panel2)] text-left text-[11px]"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    commit(moveBlockInList(blocks, block.id, -1));
                    setMenuBlockId(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-left"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Move up</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commit(moveBlockInList(blocks, block.id, 1));
                    setMenuBlockId(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-left"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Move down</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commit(duplicateBlockInList(blocks, block.id));
                    setMenuBlockId(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-left"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commit(deleteBlockInList(blocks, block.id));
                    setMenuBlockId(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-[var(--danger)] text-left"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Block Body */}
        <div className="flex-1 min-w-0 relative">
          {/* Heading 1 */}
          {block.type === "h1" &&
            (readOnly ? (
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight py-1">
                {block.text}
              </h1>
            ) : (
              <input
                ref={(el) => {
                  inputRefs.current[block.id] = el;
                }}
                value={block.text || ""}
                onChange={(e) => handleTextChange(block, e.target.value)}
                onKeyDown={(e) => handleBlockKeyDown(e, block)}
                placeholder="Heading 1"
                className="w-full text-2xl sm:text-3xl font-extrabold tracking-tight bg-transparent outline-none py-1"
              />
            ))}

          {/* Heading 2 / Legacy Heading */}
          {(block.type === "h2" || block.type === "heading") &&
            (readOnly ? (
              <h2 className="text-xl font-bold tracking-tight py-1">
                {block.text}
              </h2>
            ) : (
              <input
                ref={(el) => {
                  inputRefs.current[block.id] = el;
                }}
                value={block.text || ""}
                onChange={(e) => handleTextChange(block, e.target.value)}
                onKeyDown={(e) => handleBlockKeyDown(e, block)}
                placeholder="Heading 2"
                className="w-full text-xl font-bold tracking-tight bg-transparent outline-none py-1"
              />
            ))}

          {/* Heading 3 */}
          {block.type === "h3" &&
            (readOnly ? (
              <h3 className="text-base font-bold tracking-tight py-0.5">
                {block.text}
              </h3>
            ) : (
              <input
                ref={(el) => {
                  inputRefs.current[block.id] = el;
                }}
                value={block.text || ""}
                onChange={(e) => handleTextChange(block, e.target.value)}
                onKeyDown={(e) => handleBlockKeyDown(e, block)}
                placeholder="Heading 3"
                className="w-full text-base font-bold tracking-tight bg-transparent outline-none py-0.5"
              />
            ))}

          {/* Text */}
          {block.type === "text" &&
            (readOnly ? (
              <p className="text-sm leading-relaxed whitespace-pre-wrap py-0.5">
                {block.text}
              </p>
            ) : (
              <textarea
                ref={(el) => {
                  inputRefs.current[block.id] = el;
                }}
                value={block.text || ""}
                rows={Math.max(1, (block.text || "").split("\n").length)}
                onChange={(e) => handleTextChange(block, e.target.value)}
                onKeyDown={(e) => handleBlockKeyDown(e, block)}
                placeholder="Type '/' for commands, or Enter for a new block…"
                className="w-full text-sm bg-transparent outline-none resize-none leading-relaxed py-0.5"
              />
            ))}

          {/* Bulleted List */}
          {block.type === "bullet" && (
            <div className="flex items-start gap-2.5 py-0.5">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--text)] shrink-0" />
              {readOnly ? (
                <span className="text-sm leading-relaxed">{block.text}</span>
              ) : (
                <input
                  ref={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                  value={block.text || ""}
                  onChange={(e) => handleTextChange(block, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(e, block)}
                  placeholder="List item…"
                  className="flex-1 text-sm bg-transparent outline-none leading-relaxed"
                />
              )}
            </div>
          )}

          {/* Numbered List */}
          {block.type === "numbered" && (
            <div className="flex items-start gap-2.5 py-0.5">
              <span className="text-sm font-semibold text-[var(--muted)] w-5 shrink-0 select-none">
                {numberedIndex}.
              </span>
              {readOnly ? (
                <span className="text-sm leading-relaxed">{block.text}</span>
              ) : (
                <input
                  ref={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                  value={block.text || ""}
                  onChange={(e) => handleTextChange(block, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(e, block)}
                  placeholder="List item…"
                  className="flex-1 text-sm bg-transparent outline-none leading-relaxed"
                />
              )}
            </div>
          )}

          {/* Quote */}
          {block.type === "quote" && (
            <div className="border-l-4 border-[var(--accent)] pl-3.5 py-1 my-1 italic text-[var(--muted)]">
              {readOnly ? (
                <p className="text-sm leading-relaxed">{block.text}</p>
              ) : (
                <textarea
                  ref={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                  value={block.text || ""}
                  rows={Math.max(1, (block.text || "").split("\n").length)}
                  onChange={(e) => handleTextChange(block, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(e, block)}
                  placeholder="Empty quote…"
                  className="w-full text-sm bg-transparent outline-none resize-none leading-relaxed text-[var(--text)]"
                />
              )}
            </div>
          )}

          {/* Divider */}
          {block.type === "divider" && (
            <div className="py-2">
              <hr className="border-t border-[var(--line-strong)]" />
            </div>
          )}

          {/* Callout */}
          {block.type === "callout" && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--accent-light)] border border-[var(--accent)]/25 my-1">
              {readOnly ? (
                <span className="text-base leading-none mt-0.5 select-none">
                  {block.emoji || "💡"}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const idx = CALLOUT_EMOJIS.indexOf(block.emoji || "💡");
                    const nextEmoji =
                      CALLOUT_EMOJIS[(idx + 1) % CALLOUT_EMOJIS.length];
                    commit(
                      updateBlockInList(blocks, block.id, (b) => ({
                        ...b,
                        emoji: nextEmoji,
                      }))
                    );
                  }}
                  title="Click to cycle icon"
                  className="text-base leading-none mt-0.5 hover:scale-110 transition select-none"
                >
                  {block.emoji || "💡"}
                </button>
              )}
              {readOnly ? (
                <p className="text-sm leading-relaxed">{block.text}</p>
              ) : (
                <textarea
                  ref={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                  value={block.text || ""}
                  rows={Math.max(1, (block.text || "").split("\n").length)}
                  onChange={(e) =>
                    commit(
                      updateBlockInList(blocks, block.id, (b) => ({
                        ...b,
                        text: e.target.value,
                      }))
                    )
                  }
                  onKeyDown={(e) => handleBlockKeyDown(e, block)}
                  placeholder="Write a callout…"
                  className="flex-1 text-sm bg-transparent outline-none resize-none leading-relaxed"
                />
              )}
            </div>
          )}

          {/* Todo / Checklist */}
          {block.type === "todo" && (
            <div className="flex items-center gap-2.5 py-0.5">
              <button
                type="button"
                disabled={readOnly}
                onClick={() =>
                  commit(
                    updateBlockInList(blocks, block.id, (b) => ({
                      ...b,
                      checked: !b.checked,
                    }))
                  )
                }
                className="text-[var(--accent)] shrink-0"
              >
                {block.checked ? (
                  <CheckSquare className="w-4 h-4" />
                ) : (
                  <Square className="w-4 h-4 text-[var(--muted)]" />
                )}
              </button>
              {readOnly ? (
                <span
                  className={`text-sm ${
                    block.checked ? "line-through text-[var(--muted)]" : ""
                  }`}
                >
                  {block.text}
                </span>
              ) : (
                <input
                  ref={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                  value={block.text || ""}
                  onChange={(e) => handleTextChange(block, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(e, block)}
                  placeholder="To-do…"
                  className={`flex-1 text-sm bg-transparent outline-none ${
                    block.checked ? "line-through text-[var(--muted)]" : ""
                  }`}
                />
              )}
            </div>
          )}

          {/* Syntax-Highlighted Code Block */}
          {block.type === "code" && (
            <div className="rounded-xl overflow-hidden bg-[#0f131a] border border-[var(--line)] my-1">
              <div className="px-3 py-1.5 bg-[#171c26] border-b border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                {readOnly ? (
                  <span className="font-mono uppercase">{block.language || "typescript"}</span>
                ) : (
                  <select
                    value={block.language || "typescript"}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          language: e.target.value,
                        }))
                      )
                    }
                    className="bg-transparent text-slate-300 font-mono outline-none"
                  >
                    <option value="typescript" className="bg-[#0f131a]">typescript</option>
                    <option value="javascript" className="bg-[#0f131a]">javascript</option>
                    <option value="python" className="bg-[#0f131a]">python</option>
                    <option value="sql" className="bg-[#0f131a]">sql</option>
                    <option value="bash" className="bg-[#0f131a]">bash</option>
                    <option value="json" className="bg-[#0f131a]">json</option>
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(block.text || "");
                    setCopiedCodeId(block.id);
                    setTimeout(() => setCopiedCodeId(null), 1500);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] font-semibold"
                >
                  {copiedCodeId === block.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              {readOnly ? (
                <pre className="p-3.5 text-xs font-mono leading-5 overflow-x-auto text-[#abb2bf]">
                  <code>
                    <HighlightedCode
                      code={block.text || ""}
                      language={block.language || "typescript"}
                    />
                  </code>
                </pre>
              ) : (
                <div className="relative overflow-x-auto">
                  <pre
                    aria-hidden="true"
                    className="p-3.5 text-xs font-mono leading-5 pointer-events-none whitespace-pre-wrap break-words text-[#abb2bf] min-h-[76px]"
                  >
                    <HighlightedCode
                      code={block.text || ""}
                      language={block.language || "typescript"}
                    />
                  </pre>
                  <textarea
                    ref={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                    value={block.text || ""}
                    spellCheck={false}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          text: e.target.value,
                        }))
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Tab") {
                        e.preventDefault();
                        const ta = e.currentTarget;
                        const start = ta.selectionStart ?? 0;
                        const end = ta.selectionEnd ?? 0;
                        const val = block.text || "";
                        const nextVal = val.slice(0, start) + "  " + val.slice(end);
                        commit(
                          updateBlockInList(blocks, block.id, (b) => ({
                            ...b,
                            text: nextVal,
                          }))
                        );
                        requestAnimationFrame(() => {
                          ta.selectionStart = ta.selectionEnd = start + 2;
                        });
                      }
                    }}
                    className="absolute inset-0 w-full h-full bg-transparent text-transparent caret-white p-3.5 text-xs font-mono leading-5 outline-none resize-none whitespace-pre-wrap break-words"
                  />
                </div>
              )}
            </div>
          )}

          {/* YouTube Embed */}
          {block.type === "youtube" && (
            <div className="space-y-2.5 my-1 p-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
              {!readOnly && (
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-red-500 shrink-0" />
                  <input
                    value={block.url || ""}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          url: e.target.value,
                        }))
                      )
                    }
                    placeholder="Paste YouTube URL (e.g. https://www.youtube.com/watch?v=...)"
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                  />
                </div>
              )}
              {ytId ? (
                <div className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-[var(--line)]">
                  <iframe
                    title="YouTube video"
                    src={`https://www.youtube.com/embed/${ytId}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--line)] rounded-xl">
                  Paste a valid YouTube video URL to embed it here.
                </div>
              )}
            </div>
          )}

          {/* Web Bookmark */}
          {block.type === "bookmark" && (
            <div className="space-y-2 my-1 p-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
              {!readOnly ? (
                <div className="grid gap-1.5">
                  <input
                    value={block.title || ""}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          title: e.target.value,
                        }))
                      )
                    }
                    placeholder="Bookmark Title"
                    className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs font-bold outline-none"
                  />
                  <input
                    value={block.url || ""}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          url: e.target.value,
                        }))
                      )
                    }
                    placeholder="https://..."
                    className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs font-mono outline-none"
                  />
                  <input
                    value={block.text || ""}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          text: e.target.value,
                        }))
                      )
                    }
                    placeholder="Short description"
                    className="px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                  />
                </div>
              ) : (
                <a
                  href={block.url || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--panel2)] border border-[var(--line)] hover:border-[var(--accent)] transition"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">
                      {block.title || block.url}
                    </div>
                    {block.text && (
                      <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                        {block.text}
                      </div>
                    )}
                    <div className="text-[11px] text-[var(--accent)] truncate mt-1 font-mono">
                      {block.url}
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[var(--muted)] shrink-0" />
                </a>
              )}
            </div>
          )}

          {/* Image Block */}
          {block.type === "image" && (
            <div className="space-y-2 my-1 p-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
              {!readOnly && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-light)] text-[var(--accent)] text-xs font-semibold cursor-pointer">
                    {uploadingBlockId === block.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploadingBlockId === block.id ? "Uploading…" : "Upload to ImageKit"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingBlockId(block.id);
                        try {
                          const res = await uploadImageWithImageKit(file);
                          commit(
                            updateBlockInList(blocks, block.id, (b) => ({
                              ...b,
                              url: res.url,
                            }))
                          );
                        } finally {
                          setUploadingBlockId(null);
                        }
                      }}
                    />
                  </label>
                  <input
                    value={block.url || ""}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          url: e.target.value,
                        }))
                      )
                    }
                    placeholder="Or paste image URL…"
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                  />
                </div>
              )}
              {block.url ? (
                <figure className="space-y-1.5">
                  <img
                    src={block.url}
                    alt={block.text || "Block image"}
                    className="max-h-[420px] rounded-xl border border-[var(--line)] object-contain mx-auto"
                  />
                  {!readOnly ? (
                    <input
                      value={block.text || ""}
                      onChange={(e) =>
                        commit(
                          updateBlockInList(blocks, block.id, (b) => ({
                            ...b,
                            text: e.target.value,
                          }))
                        )
                      }
                      placeholder="Image caption…"
                      className="w-full text-center text-xs text-[var(--muted)] bg-transparent outline-none"
                    />
                  ) : (
                    block.text && (
                      <figcaption className="text-center text-xs text-[var(--muted)]">
                        {block.text}
                      </figcaption>
                    )
                  )}
                </figure>
              ) : (
                <div className="p-6 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--line)] rounded-xl">
                  Upload or paste an image URL above.
                </div>
              )}
            </div>
          )}

          {/* Inline Table Block */}
          {block.type === "table" && (
            <div className="space-y-2 overflow-x-auto my-1 p-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {(block.rows || []).map((row, ri) => (
                    <tr
                      key={ri}
                      className={ri === 0 ? "bg-[var(--panel2)] font-bold" : ""}
                    >
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="border border-[var(--line)] px-2.5 py-1.5"
                        >
                          {readOnly ? (
                            cell
                          ) : (
                            <input
                              value={cell}
                              onChange={(e) => {
                                const nextRows = (block.rows || []).map((r, rIdx) =>
                                  rIdx === ri
                                    ? r.map((c, cIdx) => (cIdx === ci ? e.target.value : c))
                                    : r
                                );
                                commit(
                                  updateBlockInList(blocks, block.id, (b) => ({
                                    ...b,
                                    rows: nextRows,
                                  }))
                                );
                              }}
                              className="w-full bg-transparent outline-none"
                            />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cols = block.rows?.[0]?.length || 3;
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          rows: [...(b.rows || []), Array(cols).fill("")],
                        }))
                      );
                    }}
                    className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold"
                  >
                    + Row
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if ((block.rows?.length || 0) <= 1) return;
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          rows: (b.rows || []).slice(0, -1),
                        }))
                      );
                    }}
                    className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold"
                  >
                    - Row
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          rows: (b.rows || []).map((r) => [...r, ""]),
                        }))
                      );
                    }}
                    className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold"
                  >
                    + Column
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if ((block.rows?.[0]?.length || 0) <= 1) return;
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          rows: (b.rows || []).map((r) => r.slice(0, -1)),
                        }))
                      );
                    }}
                    className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold"
                  >
                    - Column
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Collapsible & Nested Toggle */}
          {block.type === "toggle" && (
            <div className="space-y-2 my-1 p-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    commit(
                      updateBlockInList(blocks, block.id, (b) => ({
                        ...b,
                        open: !b.open,
                      }))
                    )
                  }
                  className="p-0.5 rounded hover:bg-[var(--panel2)] text-[var(--muted)]"
                >
                  {block.open ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
                {readOnly ? (
                  <button
                    type="button"
                    onClick={() =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          open: !b.open,
                        }))
                      )
                    }
                    className="text-sm font-bold text-left flex-1"
                  >
                    {block.text || "Toggle"}
                  </button>
                ) : (
                  <input
                    ref={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                    value={block.text || ""}
                    onChange={(e) =>
                      commit(
                        updateBlockInList(blocks, block.id, (b) => ({
                          ...b,
                          text: e.target.value,
                        }))
                      )
                    }
                    onKeyDown={(e) => handleBlockKeyDown(e, block)}
                    placeholder="Toggle header (press Enter to add item inside)…"
                    className="flex-1 text-sm font-bold bg-transparent outline-none"
                  />
                )}
              </div>

              {block.open && (
                <div className="pl-4 ml-2 border-l-2 border-[var(--line-strong)] space-y-2 pt-1">
                  {(block.children || []).map((child, cIdx, cArr) =>
                    renderBlock(child, cArr, cIdx, depth + 1)
                  )}
                  {!readOnly && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => addChildToToggle(block.id, "text")}
                        className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--accent)]"
                      >
                        + Text
                      </button>
                      <button
                        type="button"
                        onClick={() => addChildToToggle(block.id, "toggle")}
                        className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--accent)]"
                      >
                        + Nested Toggle
                      </button>
                      <button
                        type="button"
                        onClick={() => addChildToToggle(block.id, "todo")}
                        className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--accent)]"
                      >
                        + Checklist
                      </button>
                      <button
                        type="button"
                        onClick={() => addChildToToggle(block.id, "code")}
                        className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--accent)]"
                      >
                        + Code
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Slash Command Palette */}
          {!readOnly && isSlashOpen && (
            <div className="absolute left-0 top-full mt-1 w-64 max-h-64 overflow-y-auto subtle-scrollbar bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-1.5 z-50">
              {filteredSlashCommands.length === 0 ? (
                <div className="px-3 py-2 text-xs text-[var(--muted)]">
                  No matching blocks
                </div>
              ) : (
                filteredSlashCommands.map((cmd, cIdx) => {
                  const Icon = cmd.Icon;
                  const active = cIdx === slashState.activeIndex;
                  return (
                    <button
                      key={cmd.type}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applySlashCommand(block.id, cmd.type);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition ${
                        active
                          ? "bg-[var(--accent-light)] text-[var(--accent)]"
                          : "hover:bg-[var(--panel2)]"
                      }`}
                    >
                      <div className="w-7 h-7 rounded-md bg-[var(--panel2)] border border-[var(--line)] grid place-items-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {cmd.label}
                        </div>
                        <div className="text-[10px] text-[var(--muted)] truncate">
                          {cmd.desc}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact Quick-Add Block Bar */}
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-2xl bg-[var(--panel)] border border-[var(--line)] shadow-xs">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] mr-1.5">
            + Block (or type /)
          </span>
          {(
            [
              { type: "h1", label: "H1", Icon: Heading1 },
              { type: "h2", label: "H2", Icon: Heading2 },
              { type: "text", label: "Text", Icon: Type },
              { type: "bullet", label: "List", Icon: List },
              { type: "todo", label: "To-do", Icon: CheckSquare },
              { type: "toggle", label: "Toggle", Icon: FolderOpen },
              { type: "callout", label: "Callout", Icon: Lightbulb },
              { type: "quote", label: "Quote", Icon: Quote },
              { type: "divider", label: "Divider", Icon: Minus },
              { type: "code", label: "Code", Icon: Code2 },
              { type: "table", label: "Table", Icon: Table2 },
              { type: "image", label: "Image", Icon: ImageIcon },
              { type: "youtube", label: "YouTube", Icon: Video },
            ] as {
              type: BlockType;
              label: string;
              Icon: React.ComponentType<{ className?: string }>;
            }[]
          ).map(({ type, label, Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                const next = createDefaultBlock(type);
                commit([...blocks, next]);
                focusBlock(next.id);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
            >
              <Icon className="w-3 h-3" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* To-do Progress Bar */}
      {todoStats.total > 0 && (
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-xs">
          <span className="font-semibold text-[var(--muted)] shrink-0">
            Tasks: {todoStats.done}/{todoStats.total}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-[var(--panel2)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300"
              style={{
                width: `${Math.round((todoStats.done / todoStats.total) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Blocks Stack */}
      <div className="space-y-1.5">
        {blocks.map((b, idx, arr) => renderBlock(b, arr, idx, 0))}
      </div>
    </div>
  );
}
