"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { renderMarkdown } from "@/lib/markdown";

export function SlideViewer({ content }: { content: string }) {
  const slides = useMemo(() => {
    const raw = String(content || "").trim();
    if (!raw) return ["# Slide 1\n\nStart writing your presentation…"];
    return raw.split(/\r?\n---\r?\n/).map((s) => s.trim());
  }, [content]);

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index >= slides.length) setIndex(Math.max(0, slides.length - 1));
  }, [slides.length, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.key === "ArrowRight") setIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);

  const currentHtml = useMemo(
    () => renderMarkdown(slides[index] || ""),
    [slides, index]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Slide Canvas */}
      <div className="w-full min-h-[420px] md:min-h-[520px] aspect-[16/9] bg-[var(--panel)] border border-[var(--line)] rounded-[22px] shadow-[var(--shadow)] p-8 md:p-14 flex flex-col justify-center overflow-auto">
        <div
          className="prose !border-0 !shadow-none !p-0 !bg-transparent max-w-none"
          dangerouslySetInnerHTML={{ __html: currentHtml }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-2">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold disabled:opacity-40 hover:bg-[var(--panel2)]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all ${
                i === index
                  ? "w-6 bg-[var(--accent)]"
                  : "w-2 bg-[var(--line-strong)] hover:bg-[var(--muted)]"
              }`}
              title={`Slide ${i + 1}`}
            />
          ))}
          <span className="ml-2 text-xs font-bold text-[var(--muted)]">
            {index + 1} / {slides.length}
          </span>
        </div>

        <button
          type="button"
          disabled={index === slides.length - 1}
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold disabled:opacity-40 hover:bg-[var(--panel2)]"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
