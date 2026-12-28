import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Paperstack — Personal Writing & Knowledge Workspace",
    template: "%s | Paperstack",
  },
  applicationName: "Paperstack",
  description:
    "Full-stack personal writing and knowledge workspace supporting Block Pages, tldraw Canvas, Markdown, HTML, Docs, Sheets, Slides, Images, and PDFs with Gemini AI.",
  keywords: [
    "Paperstack",
    "notes app",
    "markdown editor",
    "tldraw canvas",
    "block notes",
    "knowledge workspace",
    "PDF viewer",
  ],
  icons: {
    icon: "/paperstack_icon.svg",
    shortcut: "/paperstack_icon.svg",
    apple: "/paperstack_icon.svg",
  },
  openGraph: {
    title: "Paperstack — Personal Writing & Knowledge Workspace",
    description:
      "Write, sketch, organize, and share Block Pages, tldraw Canvases, Markdown, HTML, Docs, Sheets, Slides, and PDFs.",
    type: "website",
    siteName: "Paperstack",
    images: [{ url: "/paperstack_icon.svg", width: 512, height: 512, alt: "Paperstack Logo" }],
  },
  twitter: {
    card: "summary",
    title: "Paperstack — Personal Writing & Knowledge Workspace",
    description:
      "Full-stack personal writing and knowledge workspace with Gemini AI and tldraw.",
    images: ["/paperstack_icon.svg"],
  },
};

const themeInitScript = `
(function() {
  try {
    var root = document.documentElement;
    var design = localStorage.getItem("paperstack-design") || "editorial";
    var preset = localStorage.getItem("paperstack-theme") || "light";
    var accent = localStorage.getItem("paperstack-accent") || (design === "editorial" ? "terracotta" : design === "bento" ? "emerald" : design === "terminal" ? "emerald" : "indigo");
    var font = localStorage.getItem("paperstack-font") || (design === "terminal" ? "mono" : "sans");
    var size = localStorage.getItem("paperstack-font-size") || "md";

    root.dataset.design = design;
    root.dataset.theme = preset === "light" ? "" : preset;

    var isDark = preset === "dark" || preset === "slate" || preset === "zinc" || design === "terminal";
    var accents = {
      terracotta: ["#b84414", "#faece4"],
      indigo: ["#5b5ce2", "#ececfd"],
      zinc: [isDark ? "#fafafa" : "#18181b", "#f4f4f5"],
      emerald: ["#10b981", "#d1fae5"],
      rose: ["#f43f5e", "#ffe4e6"],
      amber: ["#f59e0b", "#fef3c7"],
      violet: ["#8b5cf6", "#ede9fe"],
      sky: ["#0ea5e9", "#e0f2fe"]
    };
    var pair = accents[accent] || accents.terracotta;
    var hex = (design === "editorial" && accent === "terracotta" && isDark) ? "#e0652f" : pair[0];
    var fg = (accent === "zinc" && isDark) ? "#09090b" : "#ffffff";
    root.style.setProperty("--accent", hex);
    root.style.setProperty("--accent-fg", fg);
    root.style.setProperty("--accent-light", isDark ? "color-mix(in srgb, " + hex + " 16%, transparent)" : pair[1]);

    var fonts = {
      sans: 'var(--font-geist-sans), Inter, system-ui, sans-serif',
      jakarta: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
      serif: 'Georgia, "Times New Roman", serif',
      mono: 'var(--font-geist-mono), ui-monospace, monospace'
    };
    root.style.setProperty("--app-font", fonts[font] || fonts.sans);

    var sizes = { sm: "14px", md: "16px", lg: "18px", xl: "20px" };
    root.style.fontSize = sizes[size] || "16px";
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        data-design="editorial"
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        </head>
        <body className="min-h-full flex flex-col">
          <ThemeProvider>{children}</ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
