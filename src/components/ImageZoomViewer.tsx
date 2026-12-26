"use client";

import React, { useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ImageZoomViewerProps {
  src: string;
  alt: string;
}

export function ImageZoomViewer({ src, alt }: ImageZoomViewerProps) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });

  const clampScale = (next: number) => Math.min(4, Math.max(0.5, next));

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setScale((s) => clampScale(Number((s + delta).toFixed(2))));
  };

  const reset = () => {
    setScale(1);
    setPos({ x: 0, y: 0 });
  };

  return (
    <div
      onWheel={handleWheel}
      onPointerDown={(e) => {
        if (scale <= 1) return;
        setDragging(true);
        setStart({ x: e.clientX - pos.x, y: e.clientY - pos.y });
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        setPos({ x: e.clientX - start.x, y: e.clientY - start.y });
      }}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
      className={`relative w-full h-full flex-1 flex items-center justify-center overflow-hidden select-none ${
        scale > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
      }`}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        onDoubleClick={() => (scale === 1 ? setScale(2) : reset())}
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
          transition: dragging ? "none" : "transform 0.12s ease-out",
        }}
        className="max-w-full max-h-[78vh] rounded-xl object-contain"
      />

      {/* Floating Zoom Controls */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--panel)]/90 backdrop-blur-md border border-[var(--line)] shadow-lg text-xs font-semibold">
        <button
          type="button"
          onClick={() => setScale((s) => clampScale(Number((s - 0.25).toFixed(2))))}
          title="Zoom out"
          className="p-1 rounded-full hover:bg-[var(--panel2)]"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="min-w-[44px] text-center">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setScale((s) => clampScale(Number((s + 0.25).toFixed(2))))}
          title="Zoom in"
          className="p-1 rounded-full hover:bg-[var(--panel2)]"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={reset}
          title="Reset zoom"
          className="p-1 rounded-full hover:bg-[var(--panel2)] ml-0.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
