import mammoth from "mammoth";
import JSZip from "jszip";

export async function parseDocxToHtml(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    if (result.value && result.value.trim()) {
      return result.value;
    }
  } catch {
    // Fallback below
  }
  const title = file.name.replace(/\.[^.]+$/, "");
  return `<h1>${title}</h1><p>Imported Word document: <strong>${file.name}</strong> (${Math.round(
    file.size / 1024
  )} KB).</p>`;
}

export async function parsePptxToSlidesMarkdown(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);

    const slideEntries = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
        return na - nb;
      });

    if (slideEntries.length > 0) {
      const parser = new DOMParser();
      const slideMarkdowns: string[] = [];

      for (let i = 0; i < slideEntries.length; i++) {
        const xmlText = await zip.files[slideEntries[i]].async("text");
        const xmlDoc = parser.parseFromString(xmlText, "application/xml");
        const paragraphs = Array.from(xmlDoc.getElementsByTagName("a:p"));

        const lines: string[] = [];
        for (const p of paragraphs) {
          const textNodes = Array.from(p.getElementsByTagName("a:t"));
          const line = textNodes
            .map((t) => t.textContent || "")
            .join("")
            .trim();
          if (line) lines.push(line);
        }

        if (lines.length === 0) {
          slideMarkdowns.push(`## Slide ${i + 1}\n\n*(No text content on this slide)*`);
        } else {
          const [heading, ...rest] = lines;
          const bullets = rest.map((l) => `- ${l}`).join("\n");
          slideMarkdowns.push(
            bullets ? `# ${heading}\n\n${bullets}` : `# ${heading}`
          );
        }
      }

      return slideMarkdowns.join("\n\n---\n\n");
    }
  } catch {
    // Fallback below
  }
  const title = file.name.replace(/\.[^.]+$/, "");
  return `# ${title}\n\nImported presentation (${file.name})`;
}
