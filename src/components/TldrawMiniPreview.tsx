"use client";

import React, { useMemo } from "react";
import { PenTool } from "lucide-react";

interface TldrawShapeRecord {
  id: string;
  typeName?: string;
  type?: string;
  x?: number;
  y?: number;
  props?: {
    w?: number;
    h?: number;
    geo?: string;
    color?: string;
    size?: "s" | "m" | "l" | "xl";
    scale?: number;
    text?: string;
    richText?: {
      content?: Array<{
        content?: Array<{ text?: string }>;
      }>;
    };
    start?: { x?: number; y?: number };
    end?: { x?: number; y?: number };
    points?:
      | Record<string, { x: number; y: number }>
      | Array<{ x: number; y: number }>;
    segments?: Array<{ points?: Array<{ x: number; y: number }> }>;
  };
}

const TL_COLORS: Record<string, string> = {
  black: "#71717a",
  grey: "#9ca3af",
  "light-violet": "#c4b5fd",
  violet: "#8b5cf6",
  blue: "#3b82f6",
  "light-blue": "#38bdf8",
  yellow: "#eab308",
  orange: "#f97316",
  green: "#22c55e",
  "light-green": "#4ade80",
  "light-red": "#fb7185",
  red: "#ef4444",
  white: "#e4e4e7",
};

const TL_FONT_SIZES: Record<string, number> = {
  s: 16,
  m: 22,
  l: 32,
  xl: 42,
};

function extractShapeLines(props?: TldrawShapeRecord["props"]): string[] {
  if (!props) return [];
  if (props.text) {
    return props.text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  }
  if (props.richText?.content) {
    return props.richText.content
      .map((p) => (p.content || []).map((c) => c.text || "").join("").trim())
      .filter((l) => l.length > 0);
  }
  return [];
}

function getLinePoints(s: TldrawShapeRecord): Array<{ x: number; y: number }> {
  const pts = s.props?.points;
  if (Array.isArray(pts)) return pts;
  if (pts && typeof pts === "object") return Object.values(pts);
  if (s.props?.start || s.props?.end) {
    return [
      { x: s.props?.start?.x ?? 0, y: s.props?.start?.y ?? 0 },
      { x: s.props?.end?.x ?? 80, y: s.props?.end?.y ?? 0 },
    ];
  }
  return [];
}

interface ExcalidrawElement {
  id: string;
  type: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  strokeColor?: string;
  backgroundColor?: string;
  text?: string;
  points?: Array<[number, number]>;
  isDeleted?: boolean;
}

interface MiroMiniItem {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  title?: string;
  text?: string;
}

export function TldrawMiniPreview({ snapshotJson }: { snapshotJson: string }) {
  const { shapes, excalidrawElements, miroItems } = useMemo(() => {
    if (!snapshotJson || !snapshotJson.trim().startsWith("{")) {
      return {
        shapes: [] as TldrawShapeRecord[],
        excalidrawElements: [] as ExcalidrawElement[],
        miroItems: [] as MiroMiniItem[],
      };
    }
    try {
      const parsed = JSON.parse(snapshotJson);
      if (parsed?.engine === "miro") {
        const sceneObjs = Array.isArray(parsed.scene?.objects)
          ? parsed.scene.objects.map(
              (
                o: {
                  left?: number;
                  top?: number;
                  width?: number;
                  height?: number;
                  scaleX?: number;
                  scaleY?: number;
                  fill?: string;
                  type?: string;
                },
                idx: number
              ) => ({
                id: `f-${idx}`,
                type: o.type === "rect" ? "rect" : "sticky",
                x: (o.left ?? 0) - ((o.width ?? 80) * (o.scaleX ?? 1)) / 2,
                y: (o.top ?? 0) - ((o.height ?? 60) * (o.scaleY ?? 1)) / 2,
                w: Math.max(12, (o.width ?? 80) * (o.scaleX ?? 1)),
                h: Math.max(12, (o.height ?? 60) * (o.scaleY ?? 1)),
                color: typeof o.fill === "string" && o.fill.startsWith("#") ? "yellow" : "slate",
              })
            )
          : [];
        return {
          shapes: [] as TldrawShapeRecord[],
          excalidrawElements: [] as ExcalidrawElement[],
          miroItems: (Array.isArray(parsed.items) && parsed.items.length > 0
            ? parsed.items
            : sceneObjs) as MiroMiniItem[],
        };
      }
      if (parsed?.engine === "excalidraw" || Array.isArray(parsed?.elements)) {
        const els: ExcalidrawElement[] = (
          Array.isArray(parsed.elements) ? parsed.elements : []
        ).filter((el: ExcalidrawElement) => el && !el.isDeleted);
        return {
          shapes: [] as TldrawShapeRecord[],
          excalidrawElements: els,
          miroItems: [] as MiroMiniItem[],
        };
      }
      const store: Record<string, TldrawShapeRecord> =
        parsed?.document?.store ?? parsed?.store ?? {};
      return {
        shapes: Object.values(store).filter((rec) => rec && rec.typeName === "shape"),
        excalidrawElements: [] as ExcalidrawElement[],
        miroItems: [] as MiroMiniItem[],
      };
    } catch {
      return {
        shapes: [] as TldrawShapeRecord[],
        excalidrawElements: [] as ExcalidrawElement[],
        miroItems: [] as MiroMiniItem[],
      };
    }
  }, [snapshotJson]);

  if (miroItems.length > 0) {
    const colorMap: Record<string, string> = {
      yellow: "#fef08a",
      blue: "#bae6fd",
      green: "#bbf7d0",
      pink: "#fbcfe8",
      purple: "#ddd6fe",
      orange: "#fed7aa",
      slate: "#e2e8f0",
    };
    let mMinX = Infinity;
    let mMinY = Infinity;
    let mMaxX = -Infinity;
    let mMaxY = -Infinity;
    for (const it of miroItems) {
      mMinX = Math.min(mMinX, it.x);
      mMinY = Math.min(mMinY, it.y);
      mMaxX = Math.max(mMaxX, it.x + it.w);
      mMaxY = Math.max(mMaxY, it.y + it.h);
    }
    const pad = 28;
    const vbX = (Number.isFinite(mMinX) ? mMinX : 0) - pad;
    const vbY = (Number.isFinite(mMinY) ? mMinY : 0) - pad;
    const vbW = Math.max(200, (Number.isFinite(mMaxX) ? mMaxX - mMinX : 200) + pad * 2);
    const vbH = Math.max(120, (Number.isFinite(mMaxY) ? mMaxY - mMinY : 120) + pad * 2);

    return (
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        className="w-full h-full bg-[var(--panel)]"
        preserveAspectRatio="xMidYMid meet"
      >
        {miroItems.map((it) => (
          <rect
            key={it.id}
            x={it.x}
            y={it.y}
            width={Math.max(10, it.w)}
            height={Math.max(10, it.h)}
            rx={it.type === "frame" ? 12 : 8}
            fill={
              it.type === "frame"
                ? "rgba(91,92,226,0.08)"
                : colorMap[it.color || "yellow"] || "#fef08a"
            }
            stroke={it.type === "frame" ? "#5b5ce2" : "#94a3b8"}
            strokeWidth={it.type === "frame" ? 3 : 1.5}
          />
        ))}
      </svg>
    );
  }

  if (excalidrawElements.length > 0) {
    let eMinX = Infinity;
    let eMinY = Infinity;
    let eMaxX = -Infinity;
    let eMaxY = -Infinity;
    for (const el of excalidrawElements) {
      const w = el.width ?? 60;
      const h = el.height ?? 30;
      eMinX = Math.min(eMinX, el.x, el.x + w);
      eMinY = Math.min(eMinY, el.y, el.y + h);
      eMaxX = Math.max(eMaxX, el.x, el.x + w);
      eMaxY = Math.max(eMaxY, el.y, el.y + h);
    }
    const pad = 24;
    const vbX = (Number.isFinite(eMinX) ? eMinX : 0) - pad;
    const vbY = (Number.isFinite(eMinY) ? eMinY : 0) - pad;
    const vbW = Math.max(120, (Number.isFinite(eMaxX) ? eMaxX - eMinX : 120) + pad * 2);
    const vbH = Math.max(80, (Number.isFinite(eMaxY) ? eMaxY - eMinY : 80) + pad * 2);

    return (
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        className="w-full h-full bg-[var(--panel)]"
        preserveAspectRatio="xMidYMid meet"
      >
        {excalidrawElements.map((el: ExcalidrawElement) => {
          const stroke = el.strokeColor && el.strokeColor !== "transparent" ? el.strokeColor : "#5b5ce2";
          const fill = el.backgroundColor && el.backgroundColor !== "transparent" ? el.backgroundColor : "none";
          const w = el.width ?? 0;
          const h = el.height ?? 0;
          if (el.type === "ellipse") {
            return (
              <ellipse
                key={el.id}
                cx={el.x + w / 2}
                cy={el.y + h / 2}
                rx={Math.max(4, Math.abs(w) / 2)}
                ry={Math.max(4, Math.abs(h) / 2)}
                stroke={stroke}
                fill={fill}
                strokeWidth={2}
              />
            );
          }
          if ((el.type === "line" || el.type === "arrow" || el.type === "freedraw") && el.points?.length) {
            const d = el.points
              .map(([px, py]: [number, number], idx: number) => `${idx === 0 ? "M" : "L"} ${el.x + px} ${el.y + py}`)
              .join(" ");
            return (
              <path
                key={el.id}
                d={d}
                stroke={stroke}
                fill="none"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          }
          if (el.type === "text" && el.text) {
            return (
              <text
                key={el.id}
                x={el.x}
                y={el.y + 18}
                fill={stroke}
                fontSize={16}
                fontFamily="sans-serif"
              >
                {el.text.slice(0, 28)}
              </text>
            );
          }
          return (
            <rect
              key={el.id}
              x={el.x}
              y={el.y}
              width={Math.max(6, Math.abs(w))}
              height={Math.max(6, Math.abs(h))}
              rx={4}
              stroke={stroke}
              fill={fill}
              strokeWidth={2}
            />
          );
        })}
      </svg>
    );
  }

  if (shapes.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-center">
        <div className="w-9 h-9 rounded-xl bg-[var(--accent-light)] text-[var(--accent)] grid place-items-center">
          <PenTool className="w-4 h-4" />
        </div>
        <span className="text-[11px] font-medium text-[var(--muted)]">
          Blank Canvas — click to draw
        </span>
      </div>
    );
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const expand = (px: number, py: number) => {
    minX = Math.min(minX, px);
    minY = Math.min(minY, py);
    maxX = Math.max(maxX, px);
    maxY = Math.max(maxY, py);
  };

  for (const s of shapes) {
    const x = s.x ?? 0;
    const y = s.y ?? 0;
    if ((s.type === "draw" || s.type === "highlight") && s.props?.segments?.length) {
      for (const seg of s.props.segments) {
        for (const pt of seg.points || []) {
          expand(x + pt.x, y + pt.y);
        }
      }
    } else if (s.type === "arrow" || s.type === "line") {
      for (const pt of getLinePoints(s)) {
        expand(x + pt.x, y + pt.y);
      }
    } else if (s.type === "text") {
      const lines = extractShapeLines(s.props);
      const fs = (TL_FONT_SIZES[s.props?.size || "m"] || 22) * (s.props?.scale ?? 1);
      const maxLen = Math.max(6, ...lines.map((l) => l.length));
      const estW = s.props?.w ?? maxLen * fs * 0.55;
      const estH = Math.max(fs * 1.4, lines.length * fs * 1.35);
      expand(x, y);
      expand(x + estW, y + estH);
    } else {
      const w = s.props?.w ?? 120;
      const h = s.props?.h ?? 60;
      expand(x, y);
      expand(x + w, y + h);
    }
  }

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 400;
    maxY = 300;
  }

  const pad = 32;
  const vbX = minX - pad;
  const vbY = minY - pad;
  const vbW = Math.max(160, maxX - minX + pad * 2);
  const vbH = Math.max(100, maxY - minY + pad * 2);
  const sw = Math.max(2, vbW * 0.0055);

  return (
    <div className="w-full h-full p-2 flex items-center justify-center bg-[var(--panel)]/60">
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {shapes.map((s) => {
          const x = s.x ?? 0;
          const y = s.y ?? 0;
          const w = Math.abs(s.props?.w ?? 120);
          const h = Math.abs(s.props?.h ?? 60);
          const stroke = TL_COLORS[s.props?.color || "black"] || "#6366f1";
          const lines = extractShapeLines(s.props);
          const firstLine = lines[0] || "";

          if ((s.type === "draw" || s.type === "highlight") && s.props?.segments?.length) {
            const d = s.props.segments
              .map((seg) => {
                const pts = seg.points || [];
                if (pts.length === 0) return "";
                return pts
                  .map(
                    (pt, idx) =>
                      `${idx === 0 ? "M" : "L"}${(x + pt.x).toFixed(1)},${(
                        y + pt.y
                      ).toFixed(1)}`
                  )
                  .join(" ");
              })
              .join(" ");
            return (
              <path
                key={s.id}
                d={d}
                fill="none"
                stroke={stroke}
                strokeOpacity={s.type === "highlight" ? 0.4 : 1}
                strokeWidth={s.type === "highlight" ? sw * 3 : sw}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          }

          if (s.type === "arrow" || s.type === "line") {
            const pts = getLinePoints(s);
            if (pts.length < 2) return null;
            const d = pts
              .map(
                (pt, idx) =>
                  `${idx === 0 ? "M" : "L"}${(x + pt.x).toFixed(1)},${(
                    y + pt.y
                  ).toFixed(1)}`
              )
              .join(" ");
            const prev = pts[pts.length - 2];
            const last = pts[pts.length - 1];
            const angle = Math.atan2(last.y - prev.y, last.x - prev.x);
            const headLen = sw * 3.5;
            const ax = x + last.x;
            const ay = y + last.y;
            const p1x = ax - headLen * Math.cos(angle - Math.PI / 6);
            const p1y = ay - headLen * Math.sin(angle - Math.PI / 6);
            const p2x = ax - headLen * Math.cos(angle + Math.PI / 6);
            const p2y = ay - headLen * Math.sin(angle + Math.PI / 6);

            return (
              <g key={s.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={sw}
                  strokeLinecap="round"
                />
                {s.type === "arrow" && (
                  <polygon
                    points={`${ax},${ay} ${p1x},${p1y} ${p2x},${p2y}`}
                    fill={stroke}
                  />
                )}
              </g>
            );
          }

          if (s.type === "note") {
            const nw = w || 160;
            const nh = h || 160;
            return (
              <g key={s.id}>
                <rect
                  x={x}
                  y={y}
                  width={nw}
                  height={nh}
                  rx={10}
                  fill={stroke}
                  fillOpacity={0.2}
                  stroke={stroke}
                  strokeWidth={sw * 0.8}
                />
                {firstLine && (
                  <text
                    x={x + nw / 2}
                    y={y + nh / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="currentColor"
                    fontSize={16}
                    fontWeight="600"
                  >
                    {firstLine.slice(0, 18)}
                  </text>
                )}
              </g>
            );
          }

          if (s.type === "text") {
            const fs =
              (TL_FONT_SIZES[s.props?.size || "m"] || 22) *
              (s.props?.scale ?? 1);
            const lineH = fs * 1.3;
            return (
              <text
                key={s.id}
                x={x}
                y={y + fs}
                fill={stroke === "#71717a" ? "currentColor" : stroke}
                fontSize={fs}
                fontWeight="600"
              >
                {lines.slice(0, 8).map((line, li) => (
                  <tspan key={li} x={x} dy={li === 0 ? 0 : lineH}>
                    {line.slice(0, 42)}
                  </tspan>
                ))}
              </text>
            );
          }

          if (s.type === "geo" && s.props?.geo === "ellipse") {
            return (
              <g key={s.id}>
                <ellipse
                  cx={x + w / 2}
                  cy={y + h / 2}
                  rx={w / 2}
                  ry={h / 2}
                  fill={stroke}
                  fillOpacity={0.12}
                  stroke={stroke}
                  strokeWidth={sw * 0.8}
                />
                {firstLine && (
                  <text
                    x={x + w / 2}
                    y={y + h / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="currentColor"
                    fontSize={14}
                  >
                    {firstLine.slice(0, 18)}
                  </text>
                )}
              </g>
            );
          }

          return (
            <g key={s.id}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={8}
                fill={stroke}
                fillOpacity={0.08}
                stroke={stroke}
                strokeWidth={sw * 0.8}
              />
              {firstLine && (
                <text
                  x={x + w / 2}
                  y={y + h / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="currentColor"
                  fontSize={14}
                >
                  {firstLine.slice(0, 18)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
