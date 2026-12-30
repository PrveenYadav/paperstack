import { prisma } from "./prisma";

// In-memory cache so we don't hit PostgreSQL on every GET /api/documents
const seededUsers = new Set<string>();

export async function ensureStarterDocuments(userId: string) {
  if (seededUsers.has(userId)) return;
  const count = await prisma.document.count({ where: { userId } });
  if (count > 0) {
    seededUsers.add(userId);
    return;
  }

  const starterFolder = await prisma.folder.create({
    data: {
      userId,
      name: "Getting Started",
      color: "#5b5ce2",
    },
  });

  await prisma.document.createMany({
    data: [
      {
        userId,
        folderId: starterFolder.id,
        title: "Universal Interactive Webpage Guide",
        description:
          "Full overview with responsive typography and centered desktop layout.",
        type: "MARKDOWN",
        favorite: true,
        content: `# Universal Interactive Webpage Guide

Welcome to **Paperstack** — now powered by Next.js, PostgreSQL, Clerk, CodeMirror, and Tiptap.

### Key Highlights
- **Desktop Preview**: Centered by default with full-screen width toggles.
- **Adjustable Zoom**: Fine-tune size with the slider control in the top-right toolbar.
- **Split Drag Slider**: Resize the code and live preview panes by dragging the divider bar.
- **Folders & Tags**: Organize your notes into notebooks and tag collections.
- **Public Share Links**: Publish any note as a read-only web page with one click.

> "Clean aesthetics, full-stack persistence, and instant live preview."

| Feature | Status | Details |
| :--- | :---: | :--- |
| Desktop Centering | Complete | Automatic balanced layout |
| Resizable Splitter | Active | Drag divider between IDE & Preview |
| Zoom Control | 70%-160% | Slider + Quick Step Controls |

\`\`\`javascript
// Full-stack Paperstack workspace
const workspace = document.getElementById("workspace");
console.log("Workspace initialized with PostgreSQL persistence!");
\`\`\``,
      },
      {
        userId,
        folderId: starterFolder.id,
        title: "Product Landing Demo",
        description: "HTML sample rendered in centered responsive iframe.",
        type: "HTML",
        favorite: false,
        content: `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; padding: 40px 24px; background: #0f1219; color: #f2f4f8; text-align: center; }
    .badge { display: inline-block; padding: 6px 14px; background: #252a3a; color: #7a82ff; border-radius: 99px; font-size: 13px; font-weight: 700; }
    h1 { font-size: 40px; margin: 18px 0 12px; letter-spacing: -0.04em; }
    p { color: #949eb2; max-width: 500px; margin: 0 auto 28px; line-height: 1.6; }
    .btn { background: #5b5ce2; color: #fff; padding: 12px 24px; border-radius: 12px; border: 0; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="badge">Rendered Sandbox</div>
  <h1>Interactive Webpage</h1>
  <p>This HTML template renders directly in Paperstack's centered sandbox container with full isolation.</p>
  <button class="btn">Explore Features</button>
</body>
</html>`,
      },
      {
        userId,
        title: "Product Sprint & Strategy",
        description: "Rich text document with formatted list and headers.",
        type: "RICHTEXT",
        favorite: false,
        content: `<h2>Product Sprint &amp; Strategy</h2><p>Use the Tiptap rich text editor for quick notes, project sprints, and formatted documents.</p><ul><li><strong>Phase 1:</strong> Architecture layout and splitter controls</li><li><strong>Phase 2:</strong> Centered responsive canvas for ultra-wide displays</li><li><strong>Phase 3:</strong> PostgreSQL persistence &amp; public share links</li></ul>`,
      },
      {
        userId,
        title: "Executive Summary PDF Brief",
        description: "Print-ready summary template designed for export.",
        type: "PDF",
        favorite: false,
        content: `<h1>Executive Summary Brief</h1><p>Paperstack supports native print and PDF workflows. You can attach PDFs or generate printable layouts right from your workspace.</p><h3>Distribution notes</h3><p>Click <strong>Export</strong> to generate a document or trigger native browser PDF export.</p>`,
      },
    ],
  });
}
