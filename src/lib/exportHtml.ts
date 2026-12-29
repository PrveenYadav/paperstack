import hljs from "highlight.js";
import { escapeHtml } from "./markdown";
import { extractYouTubeId, PageBlock, parsePageBlocks } from "@/components/NotionPageEditor";

function renderNotionBlockToHtml(block: PageBlock, siblings: PageBlock[], idx: number): string {
  switch (block.type) {
    case "h1":
      return `<h1>${escapeHtml(block.text || "")}</h1>`;
    case "h2":
    case "heading":
      return `<h2>${escapeHtml(block.text || "")}</h2>`;
    case "h3":
      return `<h3>${escapeHtml(block.text || "")}</h3>`;
    case "text":
      return `<p>${escapeHtml(block.text || "").replace(/\n/g, "<br/>")}</p>`;
    case "bullet":
      return `<div class="ps-li"><span class="ps-dot">•</span><span>${escapeHtml(block.text || "")}</span></div>`;
    case "numbered": {
      let n = 1;
      for (let i = idx - 1; i >= 0; i--) {
        if (siblings[i].type === "numbered") n++;
        else break;
      }
      return `<div class="ps-li"><span class="ps-num">${n}.</span><span>${escapeHtml(block.text || "")}</span></div>`;
    }
    case "todo":
      return `<label class="ps-todo${block.checked ? " done" : ""}"><input type="checkbox" ${
        block.checked ? "checked" : ""
      } disabled /><span>${escapeHtml(block.text || "")}</span></label>`;
    case "quote":
      return `<blockquote>${escapeHtml(block.text || "").replace(/\n/g, "<br/>")}</blockquote>`;
    case "divider":
      return `<hr/>`;
    case "callout":
      return `<div class="ps-callout"><span class="ps-emoji">${escapeHtml(
        block.emoji || "💡"
      )}</span><div>${escapeHtml(block.text || "").replace(/\n/g, "<br/>")}</div></div>`;
    case "code": {
      const lang = (block.language || "typescript").toLowerCase();
      let highlighted = escapeHtml(block.text || "");
      try {
        highlighted = hljs.getLanguage(lang)
          ? hljs.highlight(block.text || "", { language: lang }).value
          : hljs.highlightAuto(block.text || "").value;
      } catch {
        // fallback to escaped
      }
      return `<div class="ps-code"><div class="ps-code-hdr"><span>${escapeHtml(
        lang.toUpperCase()
      )}</span><button onclick="navigator.clipboard.writeText(this.closest('.ps-code').querySelector('code').innerText);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy',1200)">Copy</button></div><pre><code>${highlighted}</code></pre></div>`;
    }
    case "toggle": {
      const children = (block.children || [])
        .map((c, ci, ca) => renderNotionBlockToHtml(c, ca, ci))
        .join("\n");
      return `<details${block.open ? " open" : ""}><summary>${escapeHtml(
        block.text || "Toggle"
      )}</summary><div class="ps-toggle-body">${children}</div></details>`;
    }
    case "youtube": {
      const ytId = extractYouTubeId(block.url || "");
      return ytId
        ? `<div class="ps-video"><iframe src="https://www.youtube.com/embed/${escapeHtml(
            ytId
          )}" allowfullscreen></iframe></div>`
        : `<p class="ps-muted">Video link: ${escapeHtml(block.url || "")}</p>`;
    }
    case "bookmark":
      return `<a class="ps-bookmark" href="${escapeHtml(
        block.url || "#"
      )}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(
        block.title || block.url || "Link"
      )}</strong>${block.text ? `<span>${escapeHtml(block.text)}</span>` : ""}<code>${escapeHtml(
        block.url || ""
      )}</code></a>`;
    case "image":
      return block.url
        ? `<figure><img src="${escapeHtml(block.url)}" alt="${escapeHtml(
            block.text || ""
          )}"/>${block.text ? `<figcaption>${escapeHtml(block.text)}</figcaption>` : ""}</figure>`
        : "";
    case "table": {
      const rows = (block.rows || [])
        .map(
          (r, ri) =>
            `<tr${ri === 0 ? ' class="hdr"' : ""}>${r
              .map((c) => `<td>${escapeHtml(c)}</td>`)
              .join("")}</tr>`
        )
        .join("");
      return `<div class="ps-table-wrap"><table><tbody>${rows}</tbody></table></div>`;
    }
    default:
      return "";
  }
}

export function exportNotionPageAsHtml(title: string, rawJson: string): string {
  const blocks = parsePageBlocks(rawJson);
  const body = blocks
    .map((b, i, arr) => renderNotionBlockToHtml(b, arr, i))
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(title)}</title>
<style>
  :root { --bg:#f8f5ef; --panel:#fffdf9; --panel2:#f1ece3; --line:#e6dfd3; --text:#1f1c18; --muted:#766e63; --accent:#b84414; --accent-light:#faece4; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:var(--bg); color:var(--text); line-height:1.65; }
  main { max-width:820px; margin:36px auto; background:var(--panel); border:1px solid var(--line); border-radius:20px; padding:40px 44px; box-shadow:0 16px 48px rgba(42,32,18,.06); }
  h1,h2,h3 { font-family: Georgia, "Iowan Old Style", serif; letter-spacing:-0.015em; margin:1.2em 0 .45em; }
  h1 { font-size:2.1rem; margin-top:0; } h2 { font-size:1.5rem; } h3 { font-size:1.15rem; }
  p { margin:0.5em 0; }
  .ps-li { display:flex; gap:10px; padding:2px 0; }
  .ps-dot, .ps-num { color:var(--accent); font-weight:700; min-width:18px; }
  .ps-todo { display:flex; align-items:center; gap:8px; padding:3px 0; }
  .ps-todo.done span { text-decoration:line-through; color:var(--muted); }
  blockquote { border-left:4px solid var(--accent); margin:12px 0; padding:6px 14px; color:var(--muted); font-style:italic; }
  hr { border:0; border-top:1px solid var(--line); margin:18px 0; }
  .ps-callout { display:flex; gap:12px; padding:14px 16px; border-radius:12px; background:var(--accent-light); border:1px solid rgba(184,68,20,.22); margin:12px 0; }
  .ps-emoji { font-size:1.15rem; }
  .ps-code { border-radius:12px; overflow:hidden; background:#0f131a; margin:14px 0; border:1px solid var(--line); }
  .ps-code-hdr { display:flex; justify-content:space-between; align-items:center; padding:6px 12px; background:#171c26; color:#9ca3af; font-size:11px; font-weight:700; font-family:ui-monospace,monospace; }
  .ps-code-hdr button { background:rgba(255,255,255,.08); color:#e5e7eb; border:0; border-radius:6px; padding:2px 8px; cursor:pointer; font-size:11px; }
  .ps-code pre { margin:0; padding:14px; overflow-x:auto; color:#abb2bf; font-family:ui-monospace,monospace; font-size:13px; }
  .hljs-keyword { color:#c678dd; } .hljs-string,.hljs-number { color:#98c379; } .hljs-comment { color:#6b7280; font-style:italic; } .hljs-title { color:#61afef; }
  details { border:1px solid var(--line); border-radius:12px; padding:10px 14px; margin:10px 0; background:var(--panel2); }
  details[open] { background:var(--panel); }
  summary { cursor:pointer; font-weight:700; }
  .ps-toggle-body { padding:10px 0 2px 14px; margin-top:8px; border-left:2px solid var(--line); }
  .ps-bookmark { display:grid; gap:3px; padding:12px 14px; border:1px solid var(--line); border-radius:12px; background:var(--panel2); color:inherit; text-decoration:none; margin:10px 0; }
  .ps-bookmark code { color:var(--accent); font-size:11px; }
  .ps-video iframe { width:100%; aspect-ratio:16/9; border:0; border-radius:12px; margin:10px 0; }
  .ps-table-wrap { overflow-x:auto; margin:12px 0; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  td { border:1px solid var(--line); padding:8px 10px; }
  tr.hdr { background:var(--panel2); font-weight:700; }
  figure { margin:14px 0; text-align:center; }
  figure img { max-width:100%; border-radius:12px; border:1px solid var(--line); }
  figcaption { font-size:12px; color:var(--muted); margin-top:6px; }
  @media (max-width:640px) { main { margin:12px; padding:24px 20px; } }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

export function exportCanvasAsHtml(title: string, rawJson: string): string {
  let svgInner = "";
  let vbW = 1000;
  let vbH = 650;
  let vbX = 0;
  let vbY = 0;
  let engineLabel = "Canvas";

  const renderFabricObj = (
    o: Record<string, unknown>,
    offsetX = 0,
    offsetY = 0,
    expand: (x: number, y: number) => void
  ): string[] => {
    const out: string[] = [];
    const type = String(o.type || "").toLowerCase();
    const sx = Number(o.scaleX ?? 1);
    const sy = Number(o.scaleY ?? 1);
    const cx = offsetX + Number(o.left ?? 0);
    const cy = offsetY + Number(o.top ?? 0);
    const opacity = o.opacity !== undefined ? Number(o.opacity) : 1;
    const fill = typeof o.fill === "string" && o.fill ? o.fill : "none";
    const stroke = typeof o.stroke === "string" && o.stroke ? o.stroke : "none";
    const sw = Number(o.strokeWidth ?? 1.5);

    if (type === "group" && Array.isArray(o.objects)) {
      for (const child of o.objects as Array<Record<string, unknown>>) {
        out.push(...renderFabricObj(child, cx, cy, expand));
      }
      return out;
    }

    if (type === "textbox" || type === "i-text" || type === "text") {
      const text = String(o.text || "");
      const fs = Number(o.fontSize || 16) * Math.max(sx, sy);
      const lines = text.split("\n");
      const textFill = fill !== "none" ? fill : "#1f2937";
      const startY = cy - ((lines.length - 1) * fs * 1.2) / 2 + fs * 0.35;
      expand(cx - 80, startY - fs);
      expand(cx + 80, startY + lines.length * fs * 1.2);
      lines.forEach((line, i) => {
        out.push(
          `<text x="${cx}" y="${startY + i * fs * 1.2}" text-anchor="middle" fill="${escapeHtml(
            textFill
          )}" opacity="${opacity}" font-size="${fs}" font-weight="${
            o.fontWeight === "bold" ? "700" : "400"
          }" font-family="system-ui,sans-serif">${escapeHtml(line)}</text>`
        );
      });
      return out;
    }

    if (type === "ellipse") {
      const rx = Number(o.rx || 50) * sx;
      const ry = Number(o.ry || 40) * sy;
      expand(cx - rx, cy - ry);
      expand(cx + rx, cy + ry);
      out.push(
        `<ellipse cx="${cx}" cy="${cy}" rx="${Math.abs(rx)}" ry="${Math.abs(
          ry
        )}" fill="${escapeHtml(fill)}" stroke="${escapeHtml(
          stroke
        )}" stroke-width="${sw}" opacity="${opacity}"/>`
      );
      return out;
    }

    if (type === "polygon" && Array.isArray(o.points)) {
      const pts = (o.points as Array<{ x: number; y: number }>)
        .map((p) => {
          const px = cx + p.x * sx;
          const py = cy + p.y * sy;
          expand(px, py);
          return `${px},${py}`;
        })
        .join(" ");
      out.push(
        `<polygon points="${pts}" fill="${escapeHtml(fill)}" stroke="${escapeHtml(
          stroke
        )}" stroke-width="${sw}" opacity="${opacity}"/>`
      );
      return out;
    }

    if (type === "path" && Array.isArray(o.path)) {
      const d = (o.path as Array<Array<string | number>>)
        .map((seg) => {
          const cmd = seg[0];
          const coords = seg.slice(1).map((n, idx) => {
            const val = Number(n) * (idx % 2 === 0 ? sx : sy) + (idx % 2 === 0 ? cx : cy);
            return val;
          });
          return `${cmd} ${coords.join(" ")}`;
        })
        .join(" ");
      out.push(
        `<path d="${d}" fill="none" stroke="${escapeHtml(
          stroke !== "none" ? stroke : "#5b5ce2"
        )}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`
      );
      return out;
    }

    const w = Number(o.width || 120) * sx;
    const h = Number(o.height || 80) * sy;
    const rx = Number(o.rx || 0);
    expand(cx - w / 2, cy - h / 2);
    expand(cx + w / 2, cy + h / 2);
    out.push(
      `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${Math.abs(
        w
      )}" height="${Math.abs(h)}" rx="${rx}" fill="${escapeHtml(
        fill
      )}" stroke="${escapeHtml(stroke)}" stroke-width="${sw}" opacity="${opacity}"/>`
    );
    return out;
  };

  try {
    const parsed = JSON.parse(rawJson || "{}");
    const parts: string[] = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const expand = (x: number, y: number) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    };

    if (parsed.engine === "excalidraw" || Array.isArray(parsed.elements)) {
      engineLabel = "Excalidraw";
      for (const el of parsed.elements || []) {
        if (!el || el.isDeleted) continue;
        const x = Number(el.x || 0);
        const y = Number(el.y || 0);
        const w = Number(el.width || 0);
        const h = Number(el.height || 0);
        const stroke = el.strokeColor && el.strokeColor !== "transparent" ? el.strokeColor : "#1f1c18";
        const fill = el.backgroundColor && el.backgroundColor !== "transparent" ? el.backgroundColor : "none";
        const sw = Number(el.strokeWidth || 2);
        const op = el.opacity !== undefined ? Number(el.opacity) / 100 : 1;
        expand(x, y);
        expand(x + w, y + h);

        if (el.type === "ellipse") {
          parts.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${Math.abs(w) / 2}" ry="${Math.abs(h) / 2}" stroke="${escapeHtml(stroke)}" fill="${escapeHtml(fill)}" stroke-width="${sw}" opacity="${op}"/>`);
        } else if (el.type === "diamond") {
          const pts = `${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`;
          parts.push(`<polygon points="${pts}" stroke="${escapeHtml(stroke)}" fill="${escapeHtml(fill)}" stroke-width="${sw}" opacity="${op}"/>`);
        } else if ((el.type === "line" || el.type === "arrow" || el.type === "freedraw") && Array.isArray(el.points) && el.points.length) {
          const d = el.points.map(([px, py]: [number, number], i: number) => {
            expand(x + px, y + py);
            return `${i === 0 ? "M" : "L"} ${x + px} ${y + py}`;
          }).join(" ");
          const marker = el.type === "arrow" ? ' marker-end="url(#ps-arrow)"' : "";
          parts.push(`<path d="${d}" stroke="${escapeHtml(stroke)}" fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"${marker}/>`);
        } else if (el.type === "text" && el.text) {
          const fs = Number(el.fontSize || 18);
          String(el.text).split("\n").forEach((line, li) => {
            parts.push(`<text x="${x}" y="${y + fs + li * fs * 1.25}" fill="${escapeHtml(stroke)}" font-size="${fs}" opacity="${op}" font-family="system-ui,sans-serif">${escapeHtml(line)}</text>`);
          });
        } else {
          parts.push(`<rect x="${x}" y="${y}" width="${Math.max(4, Math.abs(w))}" height="${Math.max(4, Math.abs(h))}" rx="8" stroke="${escapeHtml(stroke)}" fill="${escapeHtml(fill)}" stroke-width="${sw}" opacity="${op}"/>`);
        }
      }
    } else if (parsed.engine === "miro") {
      engineLabel = "Miro Board";
      const objs = Array.isArray(parsed.scene?.objects) ? parsed.scene.objects : [];
      for (const o of objs) {
        parts.push(...renderFabricObj(o as Record<string, unknown>, 0, 0, expand));
      }
    } else {
      engineLabel = "tldraw";
      const store = parsed?.document?.store ?? parsed?.store ?? {};
      for (const rec of Object.values(store) as Array<Record<string, unknown>>) {
        if (!rec || rec.typeName !== "shape") continue;
        const x = Number(rec.x || 0);
        const y = Number(rec.y || 0);
        const props = (rec.props || {}) as Record<string, unknown>;
        if ((rec.type === "draw" || rec.type === "highlight") && Array.isArray(props.segments)) {
          for (const seg of props.segments as Array<{ points?: Array<{ x: number; y: number }> }>) {
            const pts = seg.points || [];
            if (!pts.length) continue;
            const d = pts.map((p, i) => {
              expand(x + p.x, y + p.y);
              return `${i === 0 ? "M" : "L"} ${x + p.x} ${y + p.y}`;
            }).join(" ");
            parts.push(`<path d="${d}" fill="none" stroke="${rec.type === "highlight" ? "#facc15" : "#1f1c18"}" stroke-width="${rec.type === "highlight" ? 14 : 2.5}" stroke-opacity="${rec.type === "highlight" ? 0.4 : 1}" stroke-linecap="round"/>`);
          }
          continue;
        }
        const w = Number(props.w || 140);
        const h = Number(props.h || 90);
        expand(x, y);
        expand(x + w, y + h);
        const rx = props.geo === "ellipse" ? 999 : 8;
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#fef08a" stroke="#5b5ce2" stroke-width="2"/>`);
        if (typeof props.text === "string" && props.text) {
          parts.push(`<text x="${x + 12}" y="${y + 28}" fill="#1f2937" font-size="14" font-family="system-ui,sans-serif">${escapeHtml(props.text)}</text>`);
        }
      }
    }

    if (Number.isFinite(minX) && Number.isFinite(maxX)) {
      const pad = 64;
      vbX = minX - pad;
      vbY = minY - pad;
      vbW = Math.max(480, maxX - minX + pad * 2);
      vbH = Math.max(320, maxY - minY + pad * 2);
    }
    svgInner = parts.join("\n");
  } catch {
    svgInner = `<text x="60" y="100" fill="#766e63" font-size="16" font-family="sans-serif">Empty or unrecognized canvas data</text>`;
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(title)} — ${escapeHtml(engineLabel)}</title>
<style>
  * { box-sizing:border-box; }
  :root { --bg:#f8f5ef; --panel:#fffdf9; --line:#e6dfd3; --text:#1f1c18; --dot:#d5cbb8; --accent:#b84414; --accent-light:#faece4; }
  body.dark { --bg:#12100e; --panel:#1c1814; --line:#2e2822; --text:#f5efe6; --dot:#332d26; --accent:#e0652f; --accent-light:#2e1f18; }
  body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--text); height:100vh; display:flex; flex-direction:column; overflow:hidden; }
  header { height:54px; padding:0 16px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--line); background:var(--panel); z-index:10; }
  .badge { font-size:10px; font-weight:800; text-transform:uppercase; padding:3px 8px; border-radius:6px; background:var(--accent-light); color:var(--accent); margin-left:8px; }
  .controls { display:flex; align-items:center; gap:6px; }
  .controls button { padding:6px 10px; border-radius:8px; border:1px solid var(--line); background:var(--panel); color:var(--text); cursor:pointer; font-weight:600; font-size:12px; }
  .controls button:hover { border-color:var(--accent); }
  #viewport { flex:1; position:relative; overflow:hidden; cursor:grab; background-image:radial-gradient(var(--dot) 1px,transparent 1px); background-size:24px 24px; touch-action:none; }
  #viewport:active { cursor:grabbing; }
  #stage { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; transform-origin:center; }
  svg { width:92%; height:90%; overflow:visible; filter:drop-shadow(0 8px 24px rgba(0,0,0,.06)); }
  .hint { position:fixed; bottom:14px; left:14px; font-size:11px; color:var(--text); opacity:.65; background:var(--panel); border:1px solid var(--line); padding:5px 10px; border-radius:8px; pointer-events:none; }
</style>
</head>
<body>
<header>
  <div><strong>${escapeHtml(title)}</strong><span class="badge">${escapeHtml(engineLabel)}</span></div>
  <div class="controls">
    <button onclick="zoomBy(-0.2)">−</button>
    <button id="zlbl" onclick="reset()">100%</button>
    <button onclick="zoomBy(0.2)">+</button>
    <button onclick="document.body.classList.toggle('dark')">Theme</button>
    <button onclick="dl()">SVG</button>
  </div>
</header>
<div id="viewport">
  <div id="stage">
    <svg id="board" xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}">
      <defs><marker id="ps-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0, 10 3.5, 0 7" fill="#1f1c18"/></marker></defs>
      ${svgInner}
    </svg>
  </div>
</div>
<div class="hint">Drag to pan • Scroll to zoom</div>
<script>
  let z=1, px=0, py=0, drag=false, sx=0, sy=0;
  const vp=document.getElementById('viewport'), st=document.getElementById('stage'), lbl=document.getElementById('zlbl');
  function apply(){ st.style.transform='translate('+px+'px,'+py+'px) scale('+z+')'; lbl.textContent=Math.round(z*100)+'%'; }
  function zoomBy(d){ z=Math.min(4,Math.max(0.2,z+d)); apply(); }
  function reset(){ z=1; px=0; py=0; apply(); }
  vp.addEventListener('pointerdown',e=>{ drag=true; sx=e.clientX-px; sy=e.clientY-py; vp.setPointerCapture(e.pointerId); });
  vp.addEventListener('pointermove',e=>{ if(!drag) return; px=e.clientX-sx; py=e.clientY-sy; apply(); });
  vp.addEventListener('pointerup',()=>{ drag=false; });
  vp.addEventListener('wheel',e=>{ e.preventDefault(); zoomBy(e.deltaY<0?0.12:-0.12); },{passive:false});
  function dl(){ const b=new Blob([document.getElementById('board').outerHTML],{type:'image/svg+xml'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='canvas.svg'; a.click(); }
</script>
</body>
</html>`;
}

const LANG_TO_EXT: Record<string, string> = {
  javascript: "js",
  typescript: "ts",
  tsx: "tsx",
  jsx: "jsx",
  python: "py",
  sql: "sql",
  json: "json",
  css: "css",
  html: "html",
  xml: "xml",
  java: "java",
  cpp: "cpp",
  c: "c",
  go: "go",
  rust: "rs",
  bash: "sh",
  shell: "sh",
  yaml: "yml",
  markdown: "md",
};

export function getExtensionForLang(lang: string): string {
  return LANG_TO_EXT[(lang || "").toLowerCase()] || "txt";
}

export function exportCodeAsHtml(title: string, code: string, lang: string): string {
  const safeLang = (lang || "javascript").toLowerCase();
  const ext = getExtensionForLang(safeLang);
  let highlighted = escapeHtml(code || "");
  try {
    highlighted = hljs.getLanguage(safeLang)
      ? hljs.highlight(code || "", { language: safeLang }).value
      : hljs.highlightAuto(code || "").value;
  } catch {
    // fallback to escaped
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(title)} — ${escapeHtml(safeLang.toUpperCase())}</title>
<style>
  * { box-sizing:border-box; }
  :root { --bg:#0f131a; --panel:#171c26; --line:#28303b; --text:#e6edf3; --muted:#9ca3af; --accent:#e0652f; }
  body.light { --bg:#f8f5ef; --panel:#fffdf9; --line:#e6dfd3; --text:#1f1c18; --muted:#766e63; --accent:#b84414; }
  body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--text); min-height:100vh; display:flex; flex-direction:column; }
  header { position:sticky; top:0; height:52px; padding:0 18px; display:flex; align-items:center; justify-content:space-between; background:var(--panel); border-bottom:1px solid var(--line); }
  .badge { font-size:10px; font-weight:800; text-transform:uppercase; padding:3px 8px; border-radius:6px; background:rgba(224,101,47,.16); color:var(--accent); margin-left:8px; font-family:ui-monospace,monospace; }
  .actions { display:flex; gap:6px; }
  button { padding:6px 10px; border-radius:8px; border:1px solid var(--line); background:transparent; color:var(--text); font-size:12px; font-weight:600; cursor:pointer; }
  button:hover { border-color:var(--accent); }
  main { flex:1; max-width:1040px; width:100%; margin:24px auto; padding:0 16px; }
  pre { margin:0; padding:20px; border-radius:14px; border:1px solid var(--line); background:var(--panel); overflow-x:auto; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; line-height:1.6; }
  body.wrap pre { white-space:pre-wrap; word-break:break-word; }
  .hljs-comment,.hljs-quote { color:#6b7280; font-style:italic; }
  .hljs-keyword,.hljs-selector-tag { color:#c678dd; }
  .hljs-string,.hljs-number,.hljs-literal { color:#98c379; }
  .hljs-title,.hljs-section,.hljs-name { color:#61afef; }
  .hljs-attr,.hljs-variable,.hljs-type { color:#e5c07b; }
  .hljs-built_in { color:#e06c75; }
</style>
</head>
<body>
<header>
  <div><strong>${escapeHtml(title)}</strong><span class="badge">${escapeHtml(safeLang)}</span></div>
  <div class="actions">
    <button onclick="document.body.classList.toggle('wrap')">Wrap</button>
    <button onclick="document.body.classList.toggle('light')">Theme</button>
    <button id="cp" onclick="navigator.clipboard.writeText(document.querySelector('code').innerText);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy',1200)">Copy</button>
    <button onclick="dl()">Download .${escapeHtml(ext)}</button>
  </div>
</header>
<main><pre><code class="hljs language-${escapeHtml(safeLang)}">${highlighted}</code></pre></main>
<script>
  function dl(){ const b=new Blob([document.querySelector('code').innerText],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='${escapeHtml(title.replace(/[\\/:*?"<>|']/g, "-"))}.${escapeHtml(ext)}'; a.click(); }
</script>
</body>
</html>`;
}
