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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col">
          <ThemeProvider>{children}</ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
