import { Marked, Tokens } from "marked";
import hljs from "highlight.js";

export function escapeHtml(str: string): string {
  return String(str ?? "").replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[c] ?? c;
  });
}

export function slugify(text: string): string {
  return String(text || "")
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[-\s]+/g, "-");
}

function stripDangerousHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function createMarkedInstance(): Marked {
  const instance = new Marked({
    gfm: true,
    breaks: false,
  });

  instance.use({
    renderer: {
      code(token: Tokens.Code) {
        const rawCode = token.text || "";
        const rawLang = (token.lang || "").trim().toLowerCase().split(/\s+/)[0];
        let highlighted = "";
        let displayLang = rawLang || "code";

        try {
          if (rawLang && hljs.getLanguage(rawLang)) {
            highlighted = hljs.highlight(rawCode, { language: rawLang }).value;
            displayLang = rawLang;
          } else {
            const auto = hljs.highlightAuto(rawCode);
            highlighted = auto.value;
            displayLang = rawLang || auto.language || "text";
          }
        } catch {
          highlighted = escapeHtml(rawCode);
        }

        return `<div class="code-box"><div class="code-hdr"><span>${escapeHtml(
          displayLang.toUpperCase()
        )}</span><button type="button" class="copy-code-btn">Copy</button></div><pre><code class="hljs language-${escapeHtml(
          displayLang
        )}">${highlighted}</code></pre></div>`;
      },
      heading(token: Tokens.Heading) {
        const text = this.parser.parseInline(token.tokens);
        const id = slugify(token.text || text);
        return `<h${token.depth} id="${escapeHtml(id)}">${text}</h${token.depth}>`;
      },
      link(token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const href = escapeHtml(token.href || "#");
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";
        const isAnchor = href.startsWith("#");
        const extra = isAnchor ? "" : ' target="_blank" rel="noopener noreferrer"';
        return `<a href="${href}"${title}${extra}>${text}</a>`;
      },
    },
  });

  return instance;
}

const markedInstance = createMarkedInstance();

/**
 * Renders full GFM Markdown + safe inline HTML (<details>, <summary>, <div>, <img>, etc.)
 * with highlight.js syntax highlighting across 190+ languages and ==highlight== support.
 */
export function renderMarkdown(src: string): string {
  const input = String(src || "").replace(/\r\n?/g, "\n");

  // Support Paperstack's ==highlight== syntax outside fenced code blocks
  const parts = input.split(/(```[\s\S]*?```)/g);
  const preprocessed = parts
    .map((part, idx) =>
      idx % 2 === 1
        ? part
        : part.replace(/==([^=\n]+)==/g, '<mark class="md-highlight">$1</mark>')
    )
    .join("");

  const html = markedInstance.parse(preprocessed, { async: false }) as string;
  return stripDangerousHtml(html);
}

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

export function extractHeadingsFromHtml(html: string): TocHeading[] {
  if (typeof window === "undefined") return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const headings = [...doc.querySelectorAll("h1, h2, h3")];
  return headings.map((h) => ({
    id: h.id || slugify(h.textContent || ""),
    text: h.textContent || "",
    level: h.tagName === "H1" ? 1 : h.tagName === "H2" ? 2 : 3,
  }));
}

export function getDocumentStats(content: string): {
  words: number;
  chars: number;
  readTime: number;
} {
  const text = String(content || "")
    .replace(/<[^>]*>/g, " ")
    .trim();
  const words = text ? (text.match(/\b[^\s]+\b/g) || []).length : 0;
  const chars = text.length;
  const readTime = Math.max(1, Math.ceil(words / 200));
  return { words, chars, readTime };
}
