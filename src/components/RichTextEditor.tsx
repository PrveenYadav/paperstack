"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ content, onChange }: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "Start writing rich text…" }),
    ],
    content,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [content, editor]);

  if (!editor) return null;

  const setLink = () => {
    const prev = editor.getAttributes("link").href || "";
    const url = window.prompt("Enter URL:", prev);
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[var(--panel)]">
      {/* Rich Text Toolbar */}
      <div className="flex items-center gap-1.5 px-3.5 py-2 border-b border-[var(--line)] bg-[var(--panel)] overflow-x-auto">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
            editor.isActive("bold")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          B
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`px-2.5 py-1 rounded-md text-xs italic font-semibold border ${
            editor.isActive("italic")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          I
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`px-2.5 py-1 rounded-md text-xs underline font-semibold border ${
            editor.isActive("underline")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          U
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap ${
            editor.isActive("bulletList")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          • List
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap ${
            editor.isActive("orderedList")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          1. List
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
            editor.isActive("heading", { level: 2 })
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
            editor.isActive("blockquote")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          Quote
        </button>
        <button
          type="button"
          onClick={setLink}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
            editor.isActive("link")
              ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
              : "bg-[var(--panel2)] border-[var(--line)]"
          }`}
        >
          Link
        </button>
      </div>

      {/* Editor Canvas */}
      <div className="flex-1 overflow-y-auto p-6 md:p-10">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
