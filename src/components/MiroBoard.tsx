"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Canvas,
  Rect,
  Ellipse,
  Triangle,
  Polygon,
  Line,
  Textbox,
  FabricImage,
  PencilBrush,
  Point,
  Shadow,
  FabricObject,
  ActiveSelection,
  Group,
} from "fabric";
import {
  MousePointer2,
  Hand,
  StickyNote,
  Square,
  Circle,
  Triangle as TriangleIcon,
  Diamond,
  Star,
  Type,
  Frame,
  MoveRight,
  PenTool,
  Highlighter,
  Image as ImageIcon,
  LayoutTemplate,
  Undo2,
  Redo2,
  Trash2,
  Copy,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid3X3,
  Download,
  Lock,
  Unlock,
  Bold,
  Italic,
  ArrowUp,
  ArrowDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  CreditCard,
  X,
} from "lucide-react";

type MiroTool =
  | "select"
  | "hand"
  | "pen"
  | "highlighter";

type DropItemKind =
  | "sticky"
  | "card"
  | "text"
  | "rect"
  | "rounded"
  | "ellipse"
  | "triangle"
  | "diamond"
  | "star"
  | "arrow"
  | "frame";

const STICKY_COLORS = [
  { key: "yellow", fill: "#fef08a", stroke: "#eab308" },
  { key: "blue", fill: "#bae6fd", stroke: "#0284c7" },
  { key: "green", fill: "#bbf7d0", stroke: "#16a34a" },
  { key: "pink", fill: "#fbcfe8", stroke: "#db2777" },
  { key: "purple", fill: "#ddd6fe", stroke: "#7c3aed" },
  { key: "orange", fill: "#fed7aa", stroke: "#ea580c" },
  { key: "white", fill: "#ffffff", stroke: "#94a3b8" },
];

const PEN_COLORS = ["#1e293b", "#5b5ce2", "#ef4444", "#16a34a", "#f97316", "#0284c7"];

function makeShadow() {
  return new Shadow({
    color: "rgba(15, 23, 42, 0.16)",
    blur: 16,
    offsetX: 0,
    offsetY: 6,
  });
}

function makeStarPoints(outerR = 55, innerR = 26): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }
  return pts;
}

function createFabricItem(
  kind: DropItemKind,
  x: number,
  y: number,
  color = "#fef08a",
  stroke = "#eab308"
): FabricObject {
  switch (kind) {
    case "sticky": {
      const box = new Rect({
        width: 210,
        height: 170,
        fill: color,
        stroke,
        strokeWidth: 1.5,
        rx: 10,
        ry: 10,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
      const label = new Textbox("Double-click to edit", {
        width: 178,
        fontSize: 16,
        fontFamily: "Inter, system-ui, sans-serif",
        fill: "#1e293b",
        textAlign: "left",
        originX: "center",
        originY: "center",
      });
      return new Group([box, label], { left: x, top: y, originX: "center", originY: "center" });
    }
    case "card": {
      const bg = new Rect({
        width: 250,
        height: 160,
        fill: "#ffffff",
        stroke: "#cbd5e1",
        strokeWidth: 1.5,
        rx: 14,
        ry: 14,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
      const bar = new Rect({
        width: 250,
        height: 10,
        fill: "#5b5ce2",
        rx: 4,
        ry: 4,
        top: -75,
        originX: "center",
        originY: "center",
      });
      const title = new Textbox("Task Card", {
        width: 220,
        fontSize: 17,
        fontWeight: "bold",
        fontFamily: "Inter, system-ui, sans-serif",
        fill: "#0f172a",
        top: -38,
        originX: "center",
        originY: "center",
      });
      const body = new Textbox("• Add notes or tasks here\n• Double-click to edit", {
        width: 220,
        fontSize: 13,
        fontFamily: "Inter, system-ui, sans-serif",
        fill: "#475569",
        top: 18,
        originX: "center",
        originY: "center",
      });
      return new Group([bg, bar, title, body], {
        left: x,
        top: y,
        originX: "center",
        originY: "center",
      });
    }
    case "text":
      return new Textbox("Double-click to type", {
        left: x,
        top: y,
        width: 240,
        fontSize: 22,
        fontWeight: "bold",
        fontFamily: "Inter, system-ui, sans-serif",
        fill: "#1e293b",
        originX: "center",
        originY: "center",
      });
    case "rect":
      return new Rect({
        left: x,
        top: y,
        width: 170,
        height: 110,
        fill: color,
        stroke,
        strokeWidth: 2,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
    case "rounded":
      return new Rect({
        left: x,
        top: y,
        width: 180,
        height: 100,
        fill: color,
        stroke,
        strokeWidth: 2,
        rx: 22,
        ry: 22,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
    case "ellipse":
      return new Ellipse({
        left: x,
        top: y,
        rx: 75,
        ry: 55,
        fill: color,
        stroke,
        strokeWidth: 2,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
    case "triangle":
      return new Triangle({
        left: x,
        top: y,
        width: 140,
        height: 120,
        fill: color,
        stroke,
        strokeWidth: 2,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
    case "diamond":
      return new Polygon(
        [
          { x: 0, y: -70 },
          { x: 85, y: 0 },
          { x: 0, y: 70 },
          { x: -85, y: 0 },
        ],
        {
          left: x,
          top: y,
          fill: color,
          stroke,
          strokeWidth: 2,
          shadow: makeShadow(),
          originX: "center",
          originY: "center",
        }
      );
    case "star":
      return new Polygon(makeStarPoints(62, 28), {
        left: x,
        top: y,
        fill: color,
        stroke,
        strokeWidth: 2,
        shadow: makeShadow(),
        originX: "center",
        originY: "center",
      });
    case "arrow": {
      const shaft = new Line([0, 0, 170, 0], {
        stroke: "#5b5ce2",
        strokeWidth: 3.5,
        originX: "center",
        originY: "center",
      });
      const head = new Triangle({
        width: 18,
        height: 18,
        fill: "#5b5ce2",
        angle: 90,
        left: 88,
        top: 0,
        originX: "center",
        originY: "center",
      });
      return new Group([shaft, head], { left: x, top: y, originX: "center", originY: "center" });
    }
    case "frame": {
      const frameRect = new Rect({
        width: 420,
        height: 320,
        fill: "rgba(91, 92, 226, 0.04)",
        stroke: "#5b5ce2",
        strokeWidth: 2,
        strokeDashArray: [8, 6],
        rx: 16,
        ry: 16,
        originX: "center",
        originY: "center",
      });
      const title = new Textbox("FRAME TITLE", {
        width: 240,
        fontSize: 13,
        fontWeight: "bold",
        fontFamily: "Inter, system-ui, sans-serif",
        fill: "#5b5ce2",
        left: -75,
        top: -140,
        originX: "center",
        originY: "center",
      });
      return new Group([frameRect, title], {
        left: x,
        top: y,
        originX: "center",
        originY: "center",
      });
    }
  }
}

interface MiroBoardProps {
  value: string;
  readOnly?: boolean;
  onChange?: (snapshotJson: string) => void;
}

export default function MiroBoard({
  value,
  readOnly = false,
  onChange,
}: MiroBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const isRestoringRef = useRef(false);
  const isPanningRef = useRef(false);
  const lastPanPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const spacePressedRef = useRef(false);

  const [tool, setTool] = useState<MiroTool>(readOnly ? "hand" : "select");
  const [grid, setGrid] = useState<"dots" | "lines" | "none">("dots");
  const [zoomPct, setZoomPct] = useState(100);
  const [penColor, setPenColor] = useState("#5b5ce2");
  const [penWidth, setPenWidth] = useState(3);
  const [activeFill, setActiveFill] = useState("#fef08a");
  const [activeStroke, setActiveStroke] = useState("#eab308");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [opacityPct, setOpacityPct] = useState(100);
  const [isTextSelected, setIsTextSelected] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);

  const persistSnapshot = useCallback(
    (pushHistory = true) => {
      const canvas = fabricRef.current;
      if (!canvas || isRestoringRef.current) return;

      const scene = canvas.toJSON();
      setIsEmpty((canvas.getObjects() || []).length === 0);

      if (pushHistory) {
        const serialized = JSON.stringify(scene);
        const sliced = historyRef.current.slice(0, historyIndexRef.current + 1);
        const next = [...sliced, serialized].slice(-35);
        historyRef.current = next;
        historyIndexRef.current = next.length - 1;
        setCanUndo(historyIndexRef.current > 0);
        setCanRedo(false);
      }

      if (readOnly || !onChange) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        onChange(
          JSON.stringify({
            engine: "miro",
            fabricVersion: 7,
            scene,
            grid,
          })
        );
      }, 450);
    },
    [grid, onChange, readOnly]
  );

  const syncSelectionState = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active) {
      setHasSelection(false);
      setIsTextSelected(false);
      setIsLocked(false);
      return;
    }
    setHasSelection(true);
    setIsLocked(Boolean(active.lockMovementX));
    setOpacityPct(Math.round((active.opacity ?? 1) * 100));
    setIsTextSelected(active.type === "textbox" || active.type === "i-text");
  }, []);

  // Initialize Fabric.js Canvas
  useEffect(() => {
    const el = canvasElRef.current;
    const container = containerRef.current;
    if (!el || !container) return;

    const canvas = new Canvas(el, {
      width: container.clientWidth || 900,
      height: container.clientHeight || 600,
      preserveObjectStacking: true,
      selection: !readOnly,
      stopContextMenu: true,
    });
    fabricRef.current = canvas;

    // Load initial scene
    const initScene = async () => {
      if (value && value.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(value);
          if (parsed.grid) setGrid(parsed.grid);
          if (parsed.scene && typeof parsed.scene === "object") {
            isRestoringRef.current = true;
            await canvas.loadFromJSON(parsed.scene);
            isRestoringRef.current = false;
          } else if (Array.isArray(parsed.items) && parsed.items.length > 0) {
            // Backward compatibility with previous non-fabric miro JSON
            isRestoringRef.current = true;
            for (const it of parsed.items) {
              const obj = createFabricItem(
                it.type === "card"
                  ? "card"
                  : it.type === "frame"
                  ? "frame"
                  : it.type === "text"
                  ? "text"
                  : it.type === "shape"
                  ? it.shapeKind || "rounded"
                  : "sticky",
                (it.x ?? 100) + (it.w ?? 180) / 2,
                (it.y ?? 100) + (it.h ?? 120) / 2
              );
              canvas.add(obj);
            }
            isRestoringRef.current = false;
          }
        } catch {
          // ignore malformed initial JSON
        }
      }
      if (readOnly) {
        canvas.forEachObject((o) => {
          o.selectable = false;
          o.evented = false;
        });
      }
      canvas.renderAll();
      setIsEmpty(canvas.getObjects().length === 0);
      const snap = JSON.stringify(canvas.toJSON());
      historyRef.current = [snap];
      historyIndexRef.current = 0;
    };
    void initScene();

    // Events
    canvas.on("object:added", () => persistSnapshot(true));
    canvas.on("object:modified", () => persistSnapshot(true));
    canvas.on("object:removed", () => persistSnapshot(true));
    canvas.on("selection:created", syncSelectionState);
    canvas.on("selection:updated", syncSelectionState);
    canvas.on("selection:cleared", syncSelectionState);

    // Double-click Group -> edit text inside sticky/card directly!
    canvas.on("mouse:dblclick", (opt) => {
      if (readOnly || !opt.target) return;
      const target = opt.target;
      if (target instanceof Group) {
        const textObj = target
          .getObjects()
          .find((o) => o instanceof Textbox) as Textbox | undefined;
        if (textObj) {
          const items = target.getObjects();
          canvas.remove(target);
          items.forEach((child) => {
            canvas.add(child);
          });
          canvas.setActiveObject(textObj);
          textObj.enterEditing();
          textObj.selectAll();
          canvas.requestRenderAll();
        }
      }
    });

    // Pan & Zoom
    canvas.on("mouse:wheel", (opt) => {
      const e = opt.e as WheelEvent;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        let z = canvas.getZoom() * (0.999 ** e.deltaY);
        z = Math.min(3, Math.max(0.2, z));
        canvas.zoomToPoint(new Point(e.offsetX, e.offsetY), z);
        setZoomPct(Math.round(z * 100));
      } else {
        const vpt = canvas.viewportTransform;
        if (vpt) {
          vpt[4] -= e.deltaX;
          vpt[5] -= e.deltaY;
          canvas.requestRenderAll();
        }
      }
    });

    canvas.on("mouse:down", (opt) => {
      const e = opt.e as MouseEvent;
      if (spacePressedRef.current || e.button === 1 || e.altKey) {
        isPanningRef.current = true;
        canvas.selection = false;
        lastPanPosRef.current = { x: e.clientX, y: e.clientY };
      }
    });

    canvas.on("mouse:move", (opt) => {
      if (!isPanningRef.current) return;
      const e = opt.e as MouseEvent;
      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] += e.clientX - lastPanPosRef.current.x;
        vpt[5] += e.clientY - lastPanPosRef.current.y;
        lastPanPosRef.current = { x: e.clientX, y: e.clientY };
        canvas.requestRenderAll();
      }
    });

    canvas.on("mouse:up", () => {
      if (isPanningRef.current) {
        isPanningRef.current = false;
        canvas.selection = !readOnly;
      }
    });

    // ResizeObserver for crisp responsive sizing
    const ro = new ResizeObserver(() => {
      if (!container) return;
      canvas.setDimensions({
        width: container.clientWidth,
        height: container.clientHeight,
      });
      canvas.requestRenderAll();
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      canvas.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly]);

  // Sync Tool -> Fabric drawing/pan mode
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (tool === "pen" || tool === "highlighter") {
      canvas.isDrawingMode = true;
      const brush = new PencilBrush(canvas);
      brush.color = tool === "highlighter" ? "rgba(250, 204, 21, 0.45)" : penColor;
      brush.width = tool === "highlighter" ? 18 : penWidth;
      canvas.freeDrawingBrush = brush;
      canvas.selection = false;
    } else if (tool === "hand") {
      canvas.isDrawingMode = false;
      canvas.selection = false;
      canvas.defaultCursor = "grab";
    } else {
      canvas.isDrawingMode = false;
      canvas.selection = !readOnly;
      canvas.defaultCursor = "default";
    }
  }, [penColor, penWidth, readOnly, tool]);

  // Hand tool drag panning
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas || tool !== "hand") return;
    const onDown = (opt: { e: unknown }) => {
      const e = opt.e as MouseEvent;
      isPanningRef.current = true;
      lastPanPosRef.current = { x: e.clientX, y: e.clientY };
    };
    canvas.on("mouse:down", onDown);
    return () => {
      canvas.off("mouse:down", onDown);
    };
  }, [tool]);

  const undo = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIndexRef.current <= 0) return;
    const nextIdx = historyIndexRef.current - 1;
    historyIndexRef.current = nextIdx;
    isRestoringRef.current = true;
    await canvas.loadFromJSON(JSON.parse(historyRef.current[nextIdx]));
    isRestoringRef.current = false;
    canvas.requestRenderAll();
    setCanUndo(nextIdx > 0);
    setCanRedo(nextIdx < historyRef.current.length - 1);
    setIsEmpty(canvas.getObjects().length === 0);
    persistSnapshot(false);
  }, [persistSnapshot]);

  const redo = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIndexRef.current >= historyRef.current.length - 1) return;
    const nextIdx = historyIndexRef.current + 1;
    historyIndexRef.current = nextIdx;
    isRestoringRef.current = true;
    await canvas.loadFromJSON(JSON.parse(historyRef.current[nextIdx]));
    isRestoringRef.current = false;
    canvas.requestRenderAll();
    setCanUndo(nextIdx > 0);
    setCanRedo(nextIdx < historyRef.current.length - 1);
    setIsEmpty(canvas.getObjects().length === 0);
    persistSnapshot(false);
  }, [persistSnapshot]);

  const deleteSelected = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || readOnly) return;
    const objs = canvas.getActiveObjects();
    if (!objs.length) return;
    canvas.discardActiveObject();
    objs.forEach((o) => canvas.remove(o));
    canvas.requestRenderAll();
    syncSelectionState();
    persistSnapshot(true);
  }, [persistSnapshot, readOnly, syncSelectionState]);

  const duplicateSelected = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!canvas || readOnly) return;
    const active = canvas.getActiveObject();
    if (!active) return;
    const cloned = await active.clone();
    canvas.discardActiveObject();
    cloned.set({ left: (cloned.left ?? 0) + 28, top: (cloned.top ?? 0) + 28 });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();
  }, [readOnly]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (e.code === "Space" && !isTyping) spacePressedRef.current = true;
      if (readOnly || isTyping) return;

      const active = fabricRef.current?.getActiveObject();
      if (active instanceof Textbox && active.isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) void redo();
        else void undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        void duplicateSelected();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const canvas = fabricRef.current;
        if (canvas && canvas.getObjects().length > 0) {
          canvas.discardActiveObject();
          const sel = new ActiveSelection(canvas.getObjects(), { canvas });
          canvas.setActiveObject(sel);
          canvas.requestRenderAll();
          syncSelectionState();
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        deleteSelected();
      } else if (e.key.toLowerCase() === "v") {
        setTool("select");
      } else if (e.key.toLowerCase() === "h") {
        setTool("hand");
      } else if (e.key.toLowerCase() === "p") {
        setTool("pen");
      } else if (e.key.toLowerCase() === "m") {
        setTool("highlighter");
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") spacePressedRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [deleteSelected, duplicateSelected, readOnly, redo, syncSelectionState, undo]);

  const addItemAtCenter = (kind: DropItemKind, clientX?: number, clientY?: number) => {
    const canvas = fabricRef.current;
    if (!canvas || readOnly) return;
    const vpt = canvas.viewportTransform || [1, 0, 0, 1, 0, 0];
    const rect = containerRef.current?.getBoundingClientRect();
    let x = ((canvas.width || 800) / 2 - vpt[4]) / vpt[0];
    let y = ((canvas.height || 500) / 2 - vpt[5]) / vpt[3];
    if (clientX !== undefined && clientY !== undefined && rect) {
      x = (clientX - rect.left - vpt[4]) / vpt[0];
      y = (clientY - rect.top - vpt[5]) / vpt[3];
    }
    const obj = createFabricItem(kind, x, y, activeFill, activeStroke);
    canvas.add(obj);
    if (kind === "frame") canvas.sendObjectToBack(obj);
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    setTool("select");
  };

  const applyTemplate = (name: "kanban" | "flowchart" | "mindmap" | "swot" | "clear") => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setTemplatesOpen(false);
    isRestoringRef.current = true;
    canvas.clear();
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    setZoomPct(100);

    if (name === "kanban") {
      const f1 = createFabricItem("frame", 230, 260);
      const f2 = createFabricItem("frame", 680, 260);
      const s1 = createFabricItem("sticky", 230, 200, "#fef08a", "#eab308");
      const s2 = createFabricItem("sticky", 680, 200, "#bbf7d0", "#16a34a");
      const c1 = createFabricItem("card", 230, 355);
      canvas.add(f1, f2, s1, s2, c1);
      canvas.sendObjectToBack(f1);
      canvas.sendObjectToBack(f2);
    } else if (name === "flowchart") {
      const a = createFabricItem("rounded", 260, 120, "#ddd6fe", "#7c3aed");
      const arr1 = createFabricItem("arrow", 440, 120);
      const b = createFabricItem("diamond", 620, 120, "#fef08a", "#eab308");
      const arr2 = createFabricItem("arrow", 800, 120);
      const c = createFabricItem("rounded", 980, 120, "#bbf7d0", "#16a34a");
      canvas.add(a, arr1, b, arr2, c);
    } else if (name === "mindmap") {
      const center = createFabricItem("ellipse", 520, 260, "#ddd6fe", "#7c3aed");
      const n1 = createFabricItem("sticky", 220, 140, "#fef08a", "#eab308");
      const n2 = createFabricItem("sticky", 220, 380, "#fbcfe8", "#db2777");
      const n3 = createFabricItem("sticky", 820, 140, "#bae6fd", "#0284c7");
      const n4 = createFabricItem("sticky", 820, 380, "#bbf7d0", "#16a34a");
      canvas.add(center, n1, n2, n3, n4);
    } else if (name === "swot") {
      const s = createFabricItem("sticky", 300, 180, "#bbf7d0", "#16a34a");
      const w = createFabricItem("sticky", 550, 180, "#fbcfe8", "#db2777");
      const o = createFabricItem("sticky", 300, 380, "#bae6fd", "#0284c7");
      const t = createFabricItem("sticky", 550, 380, "#fed7aa", "#ea580c");
      canvas.add(s, w, o, t);
    }

    isRestoringRef.current = false;
    canvas.requestRenderAll();
    persistSnapshot(true);
  };

  const addImageFromFile = async (file: File) => {
    const canvas = fabricRef.current;
    if (!canvas || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const img = await FabricImage.fromURL(dataUrl);
      const scale = Math.min(1, 360 / Math.max(img.width || 1, img.height || 1));
      img.set({ left: 320, top: 220, scaleX: scale, scaleY: scale, originX: "center", originY: "center" });
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.requestRenderAll();
    };
    reader.readAsDataURL(file);
  };

  const updateSelectedProp = (fn: (obj: FabricObject) => void) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const objs = canvas.getActiveObjects();
    if (!objs.length) return;
    objs.forEach(fn);
    canvas.requestRenderAll();
    syncSelectionState();
    persistSnapshot(true);
  };

  const handleZoom = (delta: number) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const next = Math.min(3, Math.max(0.2, canvas.getZoom() + delta));
    canvas.zoomToPoint(new Point((canvas.width || 800) / 2, (canvas.height || 500) / 2), next);
    setZoomPct(Math.round(next * 100));
  };

  const fitToContent = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    setZoomPct(100);
    canvas.requestRenderAll();
  };

  const exportPng = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL({ format: "png", multiplier: 2 });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "miro-board.png";
    a.click();
  };

  const exportSvg = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const svg = canvas.toSVG();
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "miro-board.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  const gridStyle: React.CSSProperties =
    grid === "dots"
      ? {
          backgroundImage: "radial-gradient(var(--line-strong) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }
      : grid === "lines"
      ? {
          backgroundImage:
            "linear-gradient(to right, var(--line) 1px, transparent 1px), linear-gradient(to bottom, var(--line) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }
      : {};

  return (
    <div
      ref={containerRef}
      style={gridStyle}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const kind = e.dataTransfer.getData("application/x-miro-item") as DropItemKind;
        if (kind) {
          addItemAtCenter(kind, e.clientX, e.clientY);
          return;
        }
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith("image/")) {
          void addImageFromFile(file);
        }
      }}
      className={`relative w-full h-full min-h-[500px] overflow-hidden bg-[var(--bg)] ${
        isDragOver ? "ring-2 ring-inset ring-[var(--accent)]" : ""
      }`}
    >
      <canvas ref={canvasElRef} className="block w-full h-full" />

      {/* Empty State / Starter Templates */}
      {!readOnly && isEmpty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <div className="pointer-events-auto bg-[var(--panel)]/95 backdrop-blur border border-[var(--line)] rounded-2xl p-5 shadow-xl max-w-md w-full text-center space-y-3">
            <h3 className="font-bold text-sm">Miro Board (Fabric.js Engine)</h3>
            <p className="text-xs text-[var(--muted)]">
              Drag &amp; drop items from the toolbar (or images from your desktop) onto the canvas, or launch a template:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "kanban", label: "Kanban Board" },
                  { id: "flowchart", label: "Flowchart" },
                  { id: "mindmap", label: "Mind Map" },
                  { id: "swot", label: "SWOT Grid" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t.id)}
                  className="px-3 py-2 rounded-xl bg-[var(--panel2)] border border-[var(--line)] hover:border-[var(--accent)] text-xs font-semibold transition"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top Controls */}
      {!readOnly && (
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none z-20">
          <div className="pointer-events-auto inline-flex items-center gap-1 bg-[var(--panel)]/95 backdrop-blur border border-[var(--line)] rounded-xl p-1 shadow-lg">
            <button
              type="button"
              onClick={() => void undo()}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded-lg hover:bg-[var(--panel2)] disabled:opacity-40"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void redo()}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              className="p-1.5 rounded-lg hover:bg-[var(--panel2)] disabled:opacity-40"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <div className="w-px h-5 bg-[var(--line)] mx-0.5" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setTemplatesOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-xs font-semibold"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline">Templates</span>
              </button>
              {templatesOpen && (
                <div className="absolute left-0 mt-1.5 w-44 bg-[var(--panel)] border border-[var(--line)] rounded-xl shadow-2xl p-1.5 z-30 grid gap-0.5 text-xs">
                  {(["kanban", "flowchart", "mindmap", "swot"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => applyTemplate(t)}
                      className="px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-left font-medium capitalize"
                    >
                      {t}
                    </button>
                  ))}
                  <div className="h-px bg-[var(--line)] my-1" />
                  <button
                    type="button"
                    onClick={() => applyTemplate("clear")}
                    className="px-2.5 py-1.5 rounded-lg hover:bg-[var(--panel2)] text-left font-medium text-[var(--danger)]"
                  >
                    Clear board
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pointer-events-auto inline-flex items-center gap-1 bg-[var(--panel)]/95 backdrop-blur border border-[var(--line)] rounded-xl p-1 shadow-lg text-xs">
            <button
              type="button"
              onClick={() =>
                setGrid((g) => (g === "dots" ? "lines" : g === "lines" ? "none" : "dots"))
              }
              title={`Grid: ${grid}`}
              className="p-1.5 rounded-lg hover:bg-[var(--panel2)]"
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={exportPng}
              title="Export PNG"
              className="px-2 py-1 rounded-lg hover:bg-[var(--panel2)] font-semibold"
            >
              PNG
            </button>
            <button
              type="button"
              onClick={exportSvg}
              title="Export SVG"
              className="p-1.5 rounded-lg hover:bg-[var(--panel2)]"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Contextual Format Bar (when object(s) selected) */}
      {!readOnly && hasSelection && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center gap-1.5 bg-[var(--panel)]/95 backdrop-blur border border-[var(--line)] rounded-xl px-2.5 py-1.5 shadow-xl max-w-[calc(100%-24px)]">
          {STICKY_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => {
                setActiveFill(c.fill);
                setActiveStroke(c.stroke);
                updateSelectedProp((o) => {
                  if (o instanceof Group) {
                    const first = o.getObjects()[0];
                    if (first) first.set({ fill: c.fill, stroke: c.stroke });
                  } else {
                    o.set({ fill: c.fill, stroke: c.stroke });
                  }
                });
              }}
              style={{ backgroundColor: c.fill, borderColor: c.stroke }}
              className="w-5 h-5 rounded-full border-2 hover:scale-110 transition"
            />
          ))}

          {isTextSelected && (
            <>
              <div className="w-px h-5 bg-[var(--line)] mx-0.5" />
              <button
                type="button"
                onClick={() =>
                  updateSelectedProp((o) => {
                    if (o instanceof Textbox) {
                      o.set("fontWeight", o.fontWeight === "bold" ? "normal" : "bold");
                    }
                  })
                }
                className="p-1 rounded hover:bg-[var(--panel2)]"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedProp((o) => {
                    if (o instanceof Textbox) {
                      o.set("fontStyle", o.fontStyle === "italic" ? "normal" : "italic");
                    }
                  })
                }
                className="p-1 rounded hover:bg-[var(--panel2)]"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedProp((o) => {
                    if (o instanceof Textbox) o.set("textAlign", "left");
                  })
                }
                className="p-1 rounded hover:bg-[var(--panel2)]"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedProp((o) => {
                    if (o instanceof Textbox) o.set("textAlign", "center");
                  })
                }
                className="p-1 rounded hover:bg-[var(--panel2)]"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedProp((o) => {
                    if (o instanceof Textbox) o.set("textAlign", "right");
                  })
                }
                className="p-1 rounded hover:bg-[var(--panel2)]"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <div className="w-px h-5 bg-[var(--line)] mx-0.5" />
          <input
            type="range"
            min={20}
            max={100}
            value={opacityPct}
            onChange={(e) => {
              const val = Number(e.target.value);
              setOpacityPct(val);
              updateSelectedProp((o) => o.set("opacity", val / 100));
            }}
            title={`Opacity: ${opacityPct}%`}
            className="w-16 accent-[var(--accent)]"
          />
          <button
            type="button"
            onClick={() => {
              const canvas = fabricRef.current;
              const obj = canvas?.getActiveObject();
              if (canvas && obj) {
                canvas.bringObjectToFront(obj);
                canvas.requestRenderAll();
                persistSnapshot(true);
              }
            }}
            title="Bring to front"
            className="p-1 rounded hover:bg-[var(--panel2)]"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const canvas = fabricRef.current;
              const obj = canvas?.getActiveObject();
              if (canvas && obj) {
                canvas.sendObjectToBack(obj);
                canvas.requestRenderAll();
                persistSnapshot(true);
              }
            }}
            title="Send to back"
            className="p-1 rounded hover:bg-[var(--panel2)]"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              updateSelectedProp((o) => {
                const next = !o.lockMovementX;
                o.set({
                  lockMovementX: next,
                  lockMovementY: next,
                  lockRotation: next,
                  lockScalingX: next,
                  lockScalingY: next,
                });
              })
            }
            title={isLocked ? "Unlock" : "Lock"}
            className="p-1 rounded hover:bg-[var(--panel2)]"
          >
            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void duplicateSelected()}
            title="Duplicate (Ctrl+D)"
            className="p-1 rounded hover:bg-[var(--panel2)]"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            title="Delete"
            className="p-1 rounded hover:bg-[var(--panel2)] text-[var(--danger)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              fabricRef.current?.discardActiveObject();
              fabricRef.current?.requestRenderAll();
              syncSelectionState();
            }}
            className="p-1 rounded hover:bg-[var(--panel2)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Drag & Drop Tool Dock (Vertical left on desktop, Bottom scrollable on mobile) */}
      {!readOnly && (
        <div className="absolute bottom-3 left-3 right-3 md:right-auto md:bottom-auto md:top-1/2 md:-translate-y-1/2 z-20 flex md:flex-col items-center gap-1 overflow-x-auto max-h-[82vh] bg-[var(--panel)]/95 backdrop-blur border border-[var(--line)] rounded-2xl p-1.5 shadow-xl">
          {(
            [
              { id: "select", label: "Select (V)", Icon: MousePointer2 },
              { id: "hand", label: "Pan (H / Space)", Icon: Hand },
              { id: "pen", label: "Pen (P)", Icon: PenTool },
              { id: "highlighter", label: "Highlighter (M)", Icon: Highlighter },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              title={label}
              onClick={() => setTool(id)}
              className={`p-2 rounded-xl shrink-0 transition ${
                tool === id
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
                  : "hover:bg-[var(--panel2)]"
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}

          <div className="w-px h-5 md:w-5 md:h-px bg-[var(--line)] shrink-0 my-0.5" />

          {(
            [
              { kind: "sticky", label: "Sticky Note (drag or click)", Icon: StickyNote },
              { kind: "card", label: "Task Card (drag or click)", Icon: CreditCard },
              { kind: "text", label: "Text (drag or click)", Icon: Type },
              { kind: "rect", label: "Rectangle (drag or click)", Icon: Square },
              { kind: "ellipse", label: "Circle (drag or click)", Icon: Circle },
              { kind: "triangle", label: "Triangle (drag or click)", Icon: TriangleIcon },
              { kind: "diamond", label: "Diamond (drag or click)", Icon: Diamond },
              { kind: "star", label: "Star (drag or click)", Icon: Star },
              { kind: "arrow", label: "Arrow (drag or click)", Icon: MoveRight },
              { kind: "frame", label: "Frame (drag or click)", Icon: Frame },
            ] as Array<{
              kind: DropItemKind;
              label: string;
              Icon: React.ComponentType<{ className?: string }>;
            }>
          ).map(({ kind, label, Icon }) => (
            <button
              key={kind}
              type="button"
              draggable
              title={label}
              onDragStart={(e) => {
                e.dataTransfer.setData("application/x-miro-item", kind);
              }}
              onClick={() => addItemAtCenter(kind)}
              className="p-2 rounded-xl shrink-0 hover:bg-[var(--accent-light)] hover:text-[var(--accent)] cursor-grab active:cursor-grabbing transition"
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}

          <div className="w-px h-5 md:w-5 md:h-px bg-[var(--line)] shrink-0 my-0.5" />

          <button
            type="button"
            title="Upload / Drop Image"
            onClick={() => imageInputRef.current?.click()}
            className="p-2 rounded-xl shrink-0 hover:bg-[var(--panel2)] transition"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void addImageFromFile(f);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {/* Pen Options Bar */}
      {!readOnly && tool === "pen" && (
        <div className="absolute bottom-16 left-3 md:bottom-3 md:left-16 z-20 flex items-center gap-2 bg-[var(--panel)]/95 border border-[var(--line)] rounded-xl px-2.5 py-1.5 shadow-lg">
          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setPenColor(c)}
              style={{ backgroundColor: c }}
              className={`w-5 h-5 rounded-full border-2 ${
                penColor === c ? "border-[var(--text)] scale-110" : "border-transparent"
              }`}
            />
          ))}
          <input
            type="range"
            min={1}
            max={16}
            value={penWidth}
            onChange={(e) => setPenWidth(Number(e.target.value))}
            title={`Stroke width: ${penWidth}px`}
            className="w-16 accent-[var(--accent)]"
          />
        </div>
      )}

      {/* Zoom Controls */}
      <div className="hidden sm:flex absolute bottom-3 right-3 z-20 items-center gap-1 bg-[var(--panel)]/95 backdrop-blur border border-[var(--line)] rounded-xl p-1 shadow-lg text-xs font-semibold">
        <button
          type="button"
          onClick={() => handleZoom(-0.15)}
          title="Zoom out"
          className="p-1.5 rounded-lg hover:bg-[var(--panel2)]"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToContent}
          className="px-2 py-1 rounded-lg hover:bg-[var(--panel2)] min-w-[46px]"
        >
          {zoomPct}%
        </button>
        <button
          type="button"
          onClick={() => handleZoom(0.15)}
          title="Zoom in"
          className="p-1.5 rounded-lg hover:bg-[var(--panel2)]"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToContent}
          title="Reset view"
          className="p-1.5 rounded-lg hover:bg-[var(--panel2)]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
