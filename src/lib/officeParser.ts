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

/** Parses an .xlsx spreadsheet using JSZip into a 2D array of cell strings. */
export async function parseXlsxToSheetData(file: File): Promise<string[][]> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parser = new DOMParser();

    // Load shared strings if present
    const sharedStrings: string[] = [];
    const ssFile = zip.file("xl/sharedStrings.xml");
    if (ssFile) {
      const ssXml = parser.parseFromString(await ssFile.async("text"), "application/xml");
      for (const si of Array.from(ssXml.getElementsByTagName("si"))) {
        const text = Array.from(si.getElementsByTagName("t"))
          .map((t) => t.textContent || "")
          .join("");
        sharedStrings.push(text);
      }
    }

    // Load first worksheet
    const sheetKey = Object.keys(zip.files)
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort()[0];
    if (sheetKey) {
      const sheetXml = parser.parseFromString(
        await zip.files[sheetKey].async("text"),
        "application/xml"
      );
      const rows: string[][] = [];
      for (const rowEl of Array.from(sheetXml.getElementsByTagName("row"))) {
        const cells: string[] = [];
        for (const cEl of Array.from(rowEl.getElementsByTagName("c"))) {
          const tAttr = cEl.getAttribute("t");
          const vEl = cEl.getElementsByTagName("v")[0];
          const isEl = cEl.getElementsByTagName("is")[0];
          let val = "";
          if (tAttr === "s" && vEl?.textContent) {
            val = sharedStrings[parseInt(vEl.textContent, 10)] ?? "";
          } else if (tAttr === "inlineStr" && isEl) {
            val = Array.from(isEl.getElementsByTagName("t"))
              .map((t) => t.textContent || "")
              .join("");
          } else {
            val = vEl?.textContent ?? "";
          }
          cells.push(val);
        }
        if (cells.length > 0) rows.push(cells);
      }
      if (rows.length > 0) return rows;
    }
  } catch {
    // Fallback below
  }
  return [
    ["Imported Spreadsheet", file.name],
    ["Size", `${Math.max(1, Math.round(file.size / 1024))} KB`],
  ];
}
