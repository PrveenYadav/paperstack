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
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[-\s]+/g, "-");
}

function inlineMD(text: string): string {
  let s = escapeHtml(text);
  s = s.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    '<img src="$2" alt="$1" title="$3">'
  );
  s = s.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  s = s.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  s = s.replace(/==([^=\n]+)==/g, '<mark class="md-highlight">$1</mark>');
  s = s
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>");
  s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  s = s
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>")
    .replace(/(?<!_)_([^_\n]+)_(?!_)/g, "<em>$1</em>");
  return s;
}

export function renderMarkdown(src: string): string {
  const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  let para: string[] = [];

  const flush = () => {
    if (para.length) {
      out.push("<p>" + para.map(inlineMD).join("<br>") + "</p>");
      para = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trim = line.trim();

    if (/^```/.test(trim)) {
      flush();
      const lang = trim.slice(3).trim();
      i++;
      const code: string[] = [];
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        code.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const rawCode = code.join("\n");
      out.push(
        `<div class="code-box"><button class="copy-code-btn" type="button" title="Copy code snippet">Copy</button><pre><code${
          lang ? ` class="language-${escapeHtml(lang)}"` : ""
        }>${escapeHtml(rawCode)}</code></pre></div>`
      );
      continue;
    }

    const hm = trim.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (hm) {
      flush();
      const n = hm[1].length;
      const rawTitle = hm[2].trim();
      const slug = slugify(rawTitle);
      out.push(`<h${n} id="${slug}">${inlineMD(rawTitle)}</h${n}>`);
      i++;
      continue;
    }

    if (/^(\*\s*\*\s*\*|-{3,}|_{3,})$/.test(trim)) {
      flush();
      out.push("<hr>");
      i++;
      continue;
    }

    if (/^>\s?/.test(trim)) {
      flush();
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        q.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      out.push("<blockquote>" + q.map(inlineMD).join("<br>") + "</blockquote>");
      continue;
    }

    if (
      trim.includes("|") &&
      i + 1 < lines.length &&
      lines[i + 1].trim().includes("|") &&
      /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      flush();
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((x) => x.trim());
      const head = splitRow(line);
      const body: string[][] = [];
      i += 2;
      while (
        i < lines.length &&
        lines[i].trim().includes("|") &&
        lines[i].trim() !== ""
      ) {
        body.push(splitRow(lines[i]));
        i++;
      }
      out.push(
        `<table><thead><tr>${head
          .map((c) => `<th>${inlineMD(c)}</th>`)
          .join("")}</tr></thead><tbody>${body
          .map(
            (r) =>
              `<tr>${head
                .map((_, j) => `<td>${inlineMD(r[j] || "")}</td>`)
                .join("")}</tr>`
          )
          .join("")}</tbody></table>`
      );
      continue;
    }

    const lm = trim.match(/^([-*+])\s+(?:\[([ xX])\]\s+)?(.*)$/);
    const om = trim.match(/^(\d+)\.\s+(.*)$/);
    if (lm || om) {
      flush();
      const ordered = !!om;
      const items: string[] = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        const m = ordered
          ? t.match(/^(\d+)\.\s+(.*)$/)
          : t.match(/^([-*+])\s+(?:\[([ xX])\]\s+)?(.*)$/);
        if (!m) break;
        let content = ordered ? m[2] : m[3];
        const task = !ordered && m[2] !== undefined;
        if (task) {
          content = `<input type="checkbox" disabled ${
            m[2].toLowerCase() === "x" ? "checked" : ""
          }> ${inlineMD(m[3])}`;
        }
        items.push(`<li>${task ? content : inlineMD(content)}</li>`);
        i++;
      }
      out.push(
        `<${ordered ? "ol" : "ul"}${
          ordered && om && om[1] !== "1" ? ` start="${om[1]}"` : ""
        }>${items.join("")}</${ordered ? "ol" : "ul"}>`
      );
      continue;
    }

    if (trim === "") {
      flush();
      i++;
      continue;
    }

    para.push(line);
    i++;
  }

  flush();
  return out.join("");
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
