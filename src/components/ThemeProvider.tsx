"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type DesignPreset = "editorial" | "classic" | "bento" | "terminal";
export type ThemePreset = "light" | "sepia" | "dark" | "slate" | "zinc";
export type FontPreset = "sans" | "jakarta" | "serif" | "mono";
export type FontSizePreset = "sm" | "md" | "lg" | "xl";

export const DESIGN_PRESETS: {
  id: DesignPreset;
  name: string;
  desc: string;
  bg: string;
  panel: string;
  accent: string;
  text: string;
  fontSample: string;
  defaultTheme: ThemePreset;
  defaultAccent: string;
  defaultGrid: "2" | "3" | "4" | "list";
}[] = [
  {
    id: "editorial",
    name: "Publishing Desk",
    desc: "Warm parchment, terracotta & serif spotlight (Default)",
    bg: "#f8f5ef",
    panel: "#fffdf9",
    accent: "#b84414",
    text: "#1f1c18",
    fontSample: 'Georgia, "Iowan Old Style", serif',
    defaultTheme: "light",
    defaultAccent: "terracotta",
    defaultGrid: "3",
  },
  {
    id: "classic",
    name: "Classic Studio",
    desc: "Crisp neutral surface, indigo hero & 4-col grid",
    bg: "#f5f6f8",
    panel: "#ffffff",
    accent: "#5b5ce2",
    text: "#15171c",
    fontSample: 'var(--font-geist-sans), Inter, system-ui, sans-serif',
    defaultTheme: "light",
    defaultAccent: "indigo",
    defaultGrid: "4",
  },
  {
    id: "bento",
    name: "Bento Archive",
    desc: "Soft sage paper, emerald rails & rounded bento cards",
    bg: "#f1f5f3",
    panel: "#ffffff",
    accent: "#047857",
    text: "#0f241c",
    fontSample: '"Plus Jakarta Sans", system-ui, sans-serif',
    defaultTheme: "light",
    defaultAccent: "emerald",
    defaultGrid: "3",
  },
  {
    id: "terminal",
    name: "Neo Terminal",
    desc: "Dark obsidian mono index, compact rows & green accent",
    bg: "#0c0e11",
    panel: "#12161b",
    accent: "#22c55e",
    text: "#e6edf3",
    fontSample: 'var(--font-geist-mono), ui-monospace, monospace',
    defaultTheme: "dark",
    defaultAccent: "emerald",
    defaultGrid: "list",
  },
];

export const FONT_SIZE_PRESETS: { id: FontSizePreset; label: string; px: string }[] = [
  { id: "sm", label: "Small (14px)", px: "14px" },
  { id: "md", label: "Default (16px)", px: "16px" },
  { id: "lg", label: "Large (18px)", px: "18px" },
  { id: "xl", label: "Extra Large (20px)", px: "20px" },
];

export const THEME_PRESETS: {
  id: ThemePreset;
  name: string;
  mode: "light" | "dark";
  bg: string;
  panel: string;
  text: string;
}[] = [
  { id: "light", name: "Paper Light", mode: "light", bg: "#f5f6f8", panel: "#ffffff", text: "#15171c" },
  { id: "sepia", name: "Warm Sepia", mode: "light", bg: "#f6f1e7", panel: "#fcf9f2", text: "#2a241c" },
  { id: "dark", name: "Midnight Obsidian", mode: "dark", bg: "#0b0d12", panel: "#12151c", text: "#f4f5f7" },
  { id: "slate", name: "Nordic Slate", mode: "dark", bg: "#0a101d", panel: "#11192b", text: "#f1f5f9" },
  { id: "zinc", name: "Zinc Dark", mode: "dark", bg: "#09090b", panel: "#18181b", text: "#fafafa" },
];

export const ACCENT_PALETTES: { id: string; name: string; hex: string; light: string }[] = [
  { id: "terracotta", name: "Terracotta", hex: "#b84414", light: "#faece4" },
  { id: "indigo", name: "Indigo", hex: "#5b5ce2", light: "#ececfd" },
  { id: "zinc", name: "Zinc White", hex: "#fafafa", light: "#f4f4f5" },
  { id: "emerald", name: "Emerald", hex: "#10b981", light: "#d1fae5" },
  { id: "rose", name: "Rose", hex: "#f43f5e", light: "#ffe4e6" },
  { id: "amber", name: "Amber", hex: "#f59e0b", light: "#fef3c7" },
  { id: "violet", name: "Violet", hex: "#8b5cf6", light: "#ede9fe" },
  { id: "sky", name: "Sky", hex: "#0ea5e9", light: "#e0f2fe" },
];

export const FONT_PRESETS: { id: FontPreset; name: string; css: string; sample: string }[] = [
  { id: "sans", name: "Geist / Inter", css: 'var(--font-geist-sans), Inter, system-ui, sans-serif', sample: "Clean modern UI" },
  { id: "jakarta", name: "Geometric Sans", css: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif', sample: "Crisp studio feel" },
  { id: "serif", name: "Editorial Serif", css: 'Georgia, "Times New Roman", serif', sample: "Classic long-form" },
  { id: "mono", name: "Technical Mono", css: 'var(--font-geist-mono), ui-monospace, monospace', sample: "Code & precision" },
];

interface ThemeContextValue {
  theme: "light" | "dark";
  designPreset: DesignPreset;
  themePreset: ThemePreset;
  accentId: string;
  fontPreset: FontPreset;
  fontSizePreset: FontSizePreset;
  setDesignPreset: (design: DesignPreset) => void;
  setThemePreset: (preset: ThemePreset) => void;
  setAccentId: (id: string) => void;
  setFontPreset: (font: FontPreset) => void;
  setFontSizePreset: (size: FontSizePreset) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  designPreset: "editorial",
  themePreset: "light",
  accentId: "terracotta",
  fontPreset: "sans",
  fontSizePreset: "md",
  setDesignPreset: () => {},
  setThemePreset: () => {},
  setAccentId: () => {},
  setFontPreset: () => {},
  setFontSizePreset: () => {},
  toggleTheme: () => {},
});

function applyAppearance(
  design: DesignPreset,
  preset: ThemePreset,
  accentId: string,
  font: FontPreset,
  fontSize: FontSizePreset
) {
  const root = document.documentElement;
  root.dataset.design = design;
  root.dataset.theme = preset === "light" ? "" : preset;

  const isDark = preset === "dark" || preset === "slate" || preset === "zinc";
  const palette = ACCENT_PALETTES.find((p) => p.id === accentId) ?? ACCENT_PALETTES[0];

  const effectiveHex =
    palette.id === "zinc"
      ? isDark
        ? "#fafafa"
        : "#18181b"
      : design === "editorial" && palette.id === "terracotta" && isDark
      ? "#e0652f"
      : palette.hex;
  const effectiveFg =
    palette.id === "zinc" ? (isDark ? "#09090b" : "#ffffff") : "#ffffff";

  root.style.setProperty("--accent", effectiveHex);
  root.style.setProperty("--accent-fg", effectiveFg);
  root.style.setProperty(
    "--accent-light",
    isDark
      ? `color-mix(in srgb, ${effectiveHex} 16%, transparent)`
      : palette.light
  );

  const fontObj = FONT_PRESETS.find((f) => f.id === font) ?? FONT_PRESETS[0];
  root.style.setProperty("--app-font", fontObj.css);

  const sizeObj = FONT_SIZE_PRESETS.find((s) => s.id === fontSize) ?? FONT_SIZE_PRESETS[1];
  root.style.fontSize = sizeObj.px;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [designPreset, setDesignPresetState] = useState<DesignPreset>("editorial");
  const [themePreset, setThemePresetState] = useState<ThemePreset>("light");
  const [accentId, setAccentIdState] = useState<string>("terracotta");
  const [fontPreset, setFontPresetState] = useState<FontPreset>("sans");
  const [fontSizePreset, setFontSizePresetState] = useState<FontSizePreset>("md");

  useEffect(() => {
    const savedDesign =
      (localStorage.getItem("paperstack-design") as DesignPreset) || "editorial";
    const savedPreset =
      (localStorage.getItem("paperstack-theme") as ThemePreset) || "light";
    const savedAccent =
      localStorage.getItem("paperstack-accent") ||
      (savedDesign === "editorial" ? "terracotta" : "indigo");
    const savedFont =
      (localStorage.getItem("paperstack-font") as FontPreset) || "sans";
    const savedSize =
      (localStorage.getItem("paperstack-font-size") as FontSizePreset) || "md";

    setDesignPresetState(savedDesign);
    setThemePresetState(savedPreset);
    setAccentIdState(savedAccent);
    setFontPresetState(savedFont);
    setFontSizePresetState(savedSize);
    applyAppearance(savedDesign, savedPreset, savedAccent, savedFont, savedSize);
  }, []);

  const setDesignPreset = (design: DesignPreset) => {
    setDesignPresetState(design);
    localStorage.setItem("paperstack-design", design);
    const presetObj = DESIGN_PRESETS.find((d) => d.id === design) ?? DESIGN_PRESETS[0];
    setThemePresetState(presetObj.defaultTheme);
    localStorage.setItem("paperstack-theme", presetObj.defaultTheme);
    setAccentIdState(presetObj.defaultAccent);
    localStorage.setItem("paperstack-accent", presetObj.defaultAccent);
    const nextFont: FontPreset = design === "terminal" ? "mono" : "sans";
    setFontPresetState(nextFont);
    localStorage.setItem("paperstack-font", nextFont);
    localStorage.setItem("paperstack-grid-mode", presetObj.defaultGrid);
    applyAppearance(design, presetObj.defaultTheme, presetObj.defaultAccent, nextFont, fontSizePreset);
  };

  const setThemePreset = (preset: ThemePreset) => {
    setThemePresetState(preset);
    localStorage.setItem("paperstack-theme", preset);
    const nextAccent = preset === "zinc" ? "zinc" : accentId;
    if (preset === "zinc") {
      setAccentIdState("zinc");
      localStorage.setItem("paperstack-accent", "zinc");
    }
    applyAppearance(designPreset, preset, nextAccent, fontPreset, fontSizePreset);
  };

  const setAccentId = (id: string) => {
    setAccentIdState(id);
    localStorage.setItem("paperstack-accent", id);
    applyAppearance(designPreset, themePreset, id, fontPreset, fontSizePreset);
  };

  const setFontPreset = (font: FontPreset) => {
    setFontPresetState(font);
    localStorage.setItem("paperstack-font", font);
    applyAppearance(designPreset, themePreset, accentId, font, fontSizePreset);
  };

  const setFontSizePreset = (size: FontSizePreset) => {
    setFontSizePresetState(size);
    localStorage.setItem("paperstack-font-size", size);
    applyAppearance(designPreset, themePreset, accentId, fontPreset, size);
  };

  const toggleTheme = () => {
    const isDark = themePreset === "dark" || themePreset === "slate" || themePreset === "zinc";
    setThemePreset(isDark ? "light" : "dark");
  };

  const theme: "light" | "dark" =
    themePreset === "dark" || themePreset === "slate" || themePreset === "zinc"
      ? "dark"
      : "light";

  return (
    <ThemeContext.Provider
      value={{
        theme,
        designPreset,
        themePreset,
        accentId,
        fontPreset,
        fontSizePreset,
        setDesignPreset,
        setThemePreset,
        setAccentId,
        setFontPreset,
        setFontSizePreset,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
