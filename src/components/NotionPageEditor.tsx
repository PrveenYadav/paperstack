"use client";

import React, { useMemo, useState } from "react";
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
  Heading2,
  FolderOpen,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { uploadImageWithImageKit } from "@/lib/imagekit";

export type BlockType =
  | "heading"
  | "text"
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
      {
        id: makeBlockId(),
        type: "callout",
        text: "Modular Block Canvas — Combine toggles, nested toggles, checklists, YouTube embeds, code blocks, images, and inline tables.",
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
            text: "You can nest toggles, checklists, and code blocks inside any toggle!",
          },
          {
            id: makeBlockId(),
            type: "toggle",
            text: "Nested Toggle inside Toggle",
            open: false,
            children: [
              {
                id: makeBlockId(),
                type: "todo",
                text: "Nested checklist item",
                checked: true,
              },
            ],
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

function createDefaultBlock(type: BlockType): PageBlock {
  switch (type) {
    case "heading":
      return { id: makeBlockId(), type, text: "Section Heading" };
    case "callout":
      return { id: makeBlockId(), type, text: "Important callout note…" };
    case "toggle":
      return {
        id: makeBlockId(),
        type,
        text: "Toggle title",
        open: true,
        children: [{ id: makeBlockId(), type: "text", text: "Inside toggle…" }],
      };
    case "todo":
      return { id: makeBlockId(), type, text: "To-do item", checked: false };
    case "code":
      return { id: makeBlockId(), type, text: "// Code snippet\nconsole.log('Hello Paperstack');" };
    case "youtube":
      return { id: makeBlockId(), type, url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" };
    case "bookmark":
      return {
        id: makeBlockId(),
        type,
        title: "Reference Link",
        url: "https://nextjs.org",
        text: "The React Framework for the Web",
      };
    case "image":
      return { id: makeBlockId(), type, url: "", text: "Image caption" };
    case "table":
      return {
        id: makeBlockId(),
        type,
        rows: [
          ["Item", "Type", "Status"],
          ["Architecture Spec", "Toggle + Code", "Ready"],
        ],
      };
    default:
      return { id: makeBlockId(), type: "text", text: "" };
  }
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

  const commit = (next: PageBlock[]) => {
    onChange?.(JSON.stringify(next));
  };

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

  const addChildToToggle = (toggleId: string, childType: BlockType) => {
    commit(
      updateBlockInList(blocks, toggleId, (b) => ({
        ...b,
        open: true,
        children: [...(b.children || []), createDefaultBlock(childType)],
      }))
    );
  };

  const renderBlock = (block: PageBlock, depth = 0): React.ReactNode => {
    const ytId = block.type === "youtube" ? extractYouTubeId(block.url || "") : null;

    return (
      <div
        key={block.id}
        className={`group relative rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3.5 transition ${
          depth > 0 ? "bg-[var(--panel2)]/50" : "shadow-xs"
        }`}
      >
        {/* Block Controls (Edit Mode) */}
        {!readOnly && (
          <div className="flex items-center justify-end gap-1 mb-2 opacity-70 group-hover:opacity-100 transition">
            <span className="mr-auto text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
              {block.type}
            </span>
            <button
              type="button"
              onClick={() => commit(moveBlockInList(blocks, block.id, -1))}
              title="Move up"
              className="p-1 rounded hover:bg-[var(--panel2)]"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => commit(moveBlockInList(blocks, block.id, 1))}
              title="Move down"
              className="p-1 rounded hover:bg-[var(--panel2)]"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => commit(deleteBlockInList(blocks, block.id))}
              title="Delete block"
              className="p-1 rounded hover:bg-[var(--panel2)] text-[var(--danger)]"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Heading */}
        {block.type === "heading" &&
          (readOnly ? (
            <h2 className="text-xl font-bold tracking-tight">{block.text}</h2>
          ) : (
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
              placeholder="Section Heading…"
              className="w-full text-lg font-bold bg-transparent outline-none"
            />
          ))}

        {/* Text */}
        {block.type === "text" &&
          (readOnly ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {block.text}
            </p>
          ) : (
            <textarea
              value={block.text || ""}
              rows={2}
              onChange={(e) =>
                commit(
                  updateBlockInList(blocks, block.id, (b) => ({
                    ...b,
                    text: e.target.value,
                  }))
                )
              }
              placeholder="Write something…"
              className="w-full text-sm bg-transparent outline-none resize-y leading-relaxed"
            />
          ))}

        {/* Callout */}
        {block.type === "callout" && (
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--accent-light)] border border-[var(--accent)]/25">
            <Lightbulb className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            {readOnly ? (
              <p className="text-sm leading-relaxed">{block.text}</p>
            ) : (
              <textarea
                value={block.text || ""}
                rows={2}
                onChange={(e) =>
                  commit(
                    updateBlockInList(blocks, block.id, (b) => ({
                      ...b,
                      text: e.target.value,
                    }))
                  )
                }
                className="flex-1 text-sm bg-transparent outline-none resize-y leading-relaxed"
              />
            )}
          </div>
        )}

        {/* Todo / Checklist */}
        {block.type === "todo" && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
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
                value={block.text || ""}
                onChange={(e) =>
                  commit(
                    updateBlockInList(blocks, block.id, (b) => ({
                      ...b,
                      text: e.target.value,
                    }))
                  )
                }
                className={`flex-1 text-sm bg-transparent outline-none ${
                  block.checked ? "line-through text-[var(--muted)]" : ""
                }`}
              />
            )}
          </div>
        )}

        {/* Code */}
        {block.type === "code" &&
          (readOnly ? (
            <pre className="bg-[#0f131a] text-[#e5e9f0] p-4 rounded-xl text-xs font-mono overflow-x-auto">
              <code>{block.text}</code>
            </pre>
          ) : (
            <textarea
              value={block.text || ""}
              rows={4}
              onChange={(e) =>
                commit(
                  updateBlockInList(blocks, block.id, (b) => ({
                    ...b,
                    text: e.target.value,
                  }))
                )
              }
              className="w-full bg-[#0f131a] text-[#e5e9f0] p-3.5 rounded-xl text-xs font-mono outline-none resize-y"
            />
          ))}

        {/* YouTube Embed */}
        {block.type === "youtube" && (
          <div className="space-y-2.5">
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
          <div className="space-y-2">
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
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--panel2)] border border-[var(--line)] hover:border-[var(--accent)] transition"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {block.title || block.url}
                  </div>
                  {block.text && (
                    <div className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                      {block.text}
                    </div>
                  )}
                  <div className="text-[10px] text-[var(--accent)] truncate mt-1">
                    {block.url}
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[var(--muted)] shrink-0 ml-3" />
              </a>
            )}
          </div>
        )}

        {/* Image */}
        {block.type === "image" && (
          <div className="space-y-2">
            {block.url ? (
              <img
                src={block.url}
                alt={block.text || "Embedded image"}
                className="max-h-80 rounded-xl object-contain mx-auto"
              />
            ) : null}
            {!readOnly && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs font-semibold cursor-pointer hover:border-[var(--accent)]">
                  {uploadingBlockId === block.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5" />
                  )}
                  <span>{block.url ? "Replace Image" : "Upload Image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingBlockId(block.id);
                      try {
                        const { url } = await uploadImageWithImageKit(f);
                        commit(
                          updateBlockInList(blocks, block.id, (b) => ({
                            ...b,
                            url,
                          }))
                        );
                      } finally {
                        setUploadingBlockId(null);
                      }
                    }}
                  />
                </label>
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
                  placeholder="Caption…"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Inline Table */}
        {block.type === "table" && (
          <div className="space-y-2 overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <tbody>
                {(block.rows || []).map((row, ri) => (
                  <tr
                    key={ri}
                    className={ri === 0 ? "bg-[var(--panel2)] font-bold" : ""}
                  >
                    {row.map((cell, ci) => (
                      <td key={ci} className="border border-[var(--line)] p-0">
                        {readOnly ? (
                          <div className="px-3 py-1.5">{cell}</div>
                        ) : (
                          <input
                            value={cell}
                            onChange={(e) => {
                              const nextRows = (block.rows || []).map((r, rIdx) =>
                                rIdx === ri
                                  ? r.map((c, cIdx) =>
                                      cIdx === ci ? e.target.value : c
                                    )
                                  : r
                              );
                              commit(
                                updateBlockInList(blocks, block.id, (b) => ({
                                  ...b,
                                  rows: nextRows,
                                }))
                              );
                            }}
                            className="w-full px-2.5 py-1.5 bg-transparent outline-none"
                          />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  const cols = block.rows?.[0]?.length || 3;
                  commit(
                    updateBlockInList(blocks, block.id, (b) => ({
                      ...b,
                      rows: [
                        ...(b.rows || []),
                        Array.from({ length: cols }, () => ""),
                      ],
                    }))
                  );
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--line)] text-xs font-semibold hover:bg-[var(--panel2)]"
              >
                <Plus className="w-3 h-3" />
                <span>Add Row</span>
              </button>
            )}
          </div>
        )}

        {/* Collapsible & Nested Toggle */}
        {block.type === "toggle" && (
          <div className="space-y-2">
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
                className="p-1 rounded-md hover:bg-[var(--panel2)] text-[var(--accent)] shrink-0"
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
                  value={block.text || ""}
                  onChange={(e) =>
                    commit(
                      updateBlockInList(blocks, block.id, (b) => ({
                        ...b,
                        text: e.target.value,
                      }))
                    )
                  }
                  placeholder="Toggle header…"
                  className="flex-1 text-sm font-bold bg-transparent outline-none"
                />
              )}
            </div>

            {block.open && (
              <div className="pl-5 ml-2 border-l-2 border-[var(--line-strong)] space-y-2.5 pt-1">
                {(block.children || []).map((child) =>
                  renderBlock(child, depth + 1)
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
                      onClick={() => addChildToToggle(block.id, "youtube")}
                      className="px-2 py-1 rounded-md bg-[var(--panel2)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--accent)]"
                    >
                      + YouTube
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
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Add Block Palette (Edit Mode) */}
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-1.5 p-3 rounded-2xl bg-[var(--panel)] border border-[var(--line)] shadow-xs">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] mr-2">
            + Add Block
          </span>
          {(
            [
              { type: "heading", label: "Heading", Icon: Heading2 },
              { type: "text", label: "Text", Icon: Type },
              { type: "toggle", label: "Toggle", Icon: FolderOpen },
              { type: "callout", label: "Callout", Icon: Lightbulb },
              { type: "todo", label: "Checklist", Icon: CheckSquare },
              { type: "youtube", label: "YouTube", Icon: Video },
              { type: "bookmark", label: "Bookmark", Icon: Bookmark },
              { type: "image", label: "Image", Icon: ImageIcon },
              { type: "code", label: "Code", Icon: Code2 },
              { type: "table", label: "Table", Icon: Table2 },
            ] as { type: BlockType; label: string; Icon: React.ComponentType<{ className?: string }> }[]
          ).map(({ type, label, Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => commit([...blocks, createDefaultBlock(type)])}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--panel2)] border border-[var(--line)] text-xs font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Blocks Stack */}
      <div className="space-y-3">{blocks.map((b) => renderBlock(b, 0))}</div>
    </div>
  );
}
