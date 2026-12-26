"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemePreset = "light" | "sepia" | "dark" | "slate" | "zinc";
export type FontPreset = "sans" | "jakarta" | "serif" | "mono";
export type FontSizePreset = "sm" | "md" | "lg" | "xl";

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
  themePreset: ThemePreset;
  accentId: string;
  fontPreset: FontPreset;
  fontSizePreset: FontSizePreset;
  setThemePreset: (preset: ThemePreset) => void;
  setAccentId: (id: string) => void;
  setFontPreset: (font: FontPreset) => void;
  setFontSizePreset: (size: FontSizePreset) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  themePreset: "light",
  accentId: "indigo",
  fontPreset: "sans",
  fontSizePreset: "md",
  setThemePreset: () => {},
  setAccentId: () => {},
  setFontPreset: () => {},
  setFontSizePreset: () => {},
  toggleTheme: () => {},
});

function applyAppearance(
  preset: ThemePreset,
  accentId: string,
  font: FontPreset,
  fontSize: FontSizePreset
) {
  const root = document.documentElement;
  root.dataset.theme = preset === "light" ? "" : preset;

  const isDark = preset === "dark" || preset === "slate" || preset === "zinc";
  const palette = ACCENT_PALETTES.find((p) => p.id === accentId) ?? ACCENT_PALETTES[0];

  const effectiveHex =
    palette.id === "zinc" ? (isDark ? "#fafafa" : "#18181b") : palette.hex;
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
  const [themePreset, setThemePresetState] = useState<ThemePreset>("light");
  const [accentId, setAccentIdState] = useState<string>("indigo");
  const [fontPreset, setFontPresetState] = useState<FontPreset>("sans");
  const [fontSizePreset, setFontSizePresetState] = useState<FontSizePreset>("md");

  useEffect(() => {
    const savedPreset = (localStorage.getItem("paperstack-theme") as ThemePreset) || "light";
    const savedAccent = localStorage.getItem("paperstack-accent") || "indigo";
    const savedFont = (localStorage.getItem("paperstack-font") as FontPreset) || "sans";
    const savedSize = (localStorage.getItem("paperstack-font-size") as FontSizePreset) || "md";

    setThemePresetState(savedPreset);
    setAccentIdState(savedAccent);
    setFontPresetState(savedFont);
    setFontSizePresetState(savedSize);
    applyAppearance(savedPreset, savedAccent, savedFont, savedSize);
  }, []);

  const setThemePreset = (preset: ThemePreset) => {
    setThemePresetState(preset);
    localStorage.setItem("paperstack-theme", preset);
    const nextAccent = preset === "zinc" ? "zinc" : accentId;
    if (preset === "zinc") {
      setAccentIdState("zinc");
      localStorage.setItem("paperstack-accent", "zinc");
    }
    applyAppearance(preset, nextAccent, fontPreset, fontSizePreset);
  };

  const setAccentId = (id: string) => {
    setAccentIdState(id);
    localStorage.setItem("paperstack-accent", id);
    applyAppearance(themePreset, id, fontPreset, fontSizePreset);
  };

  const setFontPreset = (font: FontPreset) => {
    setFontPresetState(font);
    localStorage.setItem("paperstack-font", font);
    applyAppearance(themePreset, accentId, font, fontSizePreset);
  };

  const setFontSizePreset = (size: FontSizePreset) => {
    setFontSizePresetState(size);
    localStorage.setItem("paperstack-font-size", size);
    applyAppearance(themePreset, accentId, fontPreset, size);
  };

  const toggleTheme = () => {
    const isDark = themePreset === "dark" || themePreset === "slate" || themePreset === "zinc";
    setThemePreset(isDark ? "light" : "zinc");
  };

  const theme: "light" | "dark" =
    themePreset === "dark" || themePreset === "slate" || themePreset === "zinc"
      ? "dark"
      : "light";

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themePreset,
        accentId,
        fontPreset,
        fontSizePreset,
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
