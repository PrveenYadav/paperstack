import { DocType, DocumentItem, FolderItem } from "@/types/paperstack";

export const GUEST_DOCS_KEY = "paperstack-guest-docs";
export const GUEST_FOLDERS_KEY = "paperstack-guest-folders";

function makeId(prefix: string) {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getStarterGuestDocs(): DocumentItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: "local-guide",
      userId: "guest",
      title: "Welcome to Paperstack",
      description: "Write in Markdown, HTML, Rich Text, or PDF — saved locally until you sign up.",
      type: "MARKDOWN",
      favorite: true,
      isPublic: false,
      shareId: null,
      folderId: "local-folder-start",
      folder: { id: "local-folder-start", name: "Getting Started", color: "#5b5ce2" },
      tags: [{ tag: { id: "t1", name: "guide" } }],
      content: `# Welcome to Paperstack

Start writing immediately — **no account required**. Your notes are saved in your browser's local storage, and the moment you **Sign Up**, they automatically sync to your PostgreSQL cloud library.

### What You Can Do
- **Markdown & HTML**: Powered by CodeMirror 6 with syntax highlighting and live preview.
- **Rich Text**: Powered by Tiptap with formatting toolbar.
- **PDFs**: Upload and preview PDFs or export any note to print-ready PDF.
- **Organize & Share**: Group notes into Folders & Tags, or publish any cloud note via a public share link.

\`\`\`javascript
console.log("Local-first, cloud-ready!");
\`\`\``,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "local-html-demo",
      userId: "guest",
      title: "Product Landing Demo",
      description: "Interactive HTML snippet rendered in a live sandbox.",
      type: "HTML",
      favorite: false,
      isPublic: false,
      shareId: null,
      folderId: "local-folder-start",
      folder: { id: "local-folder-start", name: "Getting Started", color: "#5b5ce2" },
      tags: [{ tag: { id: "t2", name: "html" } }],
      content: `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; padding: 36px 20px; background: #0f1219; color: #f2f4f8; text-align: center; }
    .badge { display: inline-block; padding: 5px 12px; background: #252a3a; color: #7a82ff; border-radius: 99px; font-size: 12px; font-weight: 700; }
    h1 { font-size: 32px; margin: 14px 0 10px; letter-spacing: -0.03em; }
    p { color: #949eb2; max-width: 440px; margin: 0 auto 22px; line-height: 1.5; font-size: 14px; }
    .btn { background: #5b5ce2; color: #fff; padding: 10px 20px; border-radius: 10px; border: 0; font-weight: 700; }
  </style>
</head>
<body>
  <div class="badge">Live Sandbox</div>
  <h1>Interactive Webpage</h1>
  <p>Edit HTML on the left and watch it render live on the right.</p>
  <button class="btn">Explore</button>
</body>
</html>`,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function loadGuestFolders(): FolderItem[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(GUEST_FOLDERS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  const initial: FolderItem[] = [
    { id: "local-folder-start", name: "Getting Started", color: "#5b5ce2", _count: { documents: 2 } },
  ];
  localStorage.setItem(GUEST_FOLDERS_KEY, JSON.stringify(initial));
  return initial;
}

export function saveGuestFolders(folders: FolderItem[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_FOLDERS_KEY, JSON.stringify(folders));
}

export function loadGuestDocs(): DocumentItem[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(GUEST_DOCS_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fall through
    }
  }
  const starter = getStarterGuestDocs();
  localStorage.setItem(GUEST_DOCS_KEY, JSON.stringify(starter));
  loadGuestFolders();
  return starter;
}

export function saveGuestDocs(docs: DocumentItem[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_DOCS_KEY, JSON.stringify(docs));
}

export function createGuestDoc(payload: {
  title: string;
  description: string;
  type: DocType;
  content: string;
  pdfData?: string | null;
  mediaUrl?: string | null;
  folderId: string | null;
  tags: string[];
}): DocumentItem {
  const docs = loadGuestDocs();
  const folders = loadGuestFolders();
  const folder = folders.find((f) => f.id === payload.folderId) ?? null;
  const now = new Date().toISOString();

  const created: DocumentItem = {
    id: makeId("local"),
    userId: "guest",
    title: payload.title || "Untitled document",
    description: payload.description || "",
    type: payload.type,
    content: payload.content || "",
    pdfData: payload.pdfData ?? null,
    mediaUrl: payload.mediaUrl ?? null,
    favorite: false,
    isPublic: false,
    shareId: null,
    folderId: payload.folderId,
    folder: folder ? { id: folder.id, name: folder.name, color: folder.color } : null,
    tags: payload.tags.map((name, i) => ({ tag: { id: `local-tag-${i}-${name}`, name } })),
    createdAt: now,
    updatedAt: now,
  };

  saveGuestDocs([created, ...docs]);
  return created;
}

export function getGuestDoc(id: string): DocumentItem | null {
  return loadGuestDocs().find((d) => d.id === id) ?? null;
}

export function updateGuestDoc(
  id: string,
  patch: Omit<Partial<DocumentItem>, "tags"> & { tags?: string[] }
): DocumentItem | null {
  const docs = loadGuestDocs();
  const idx = docs.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const folders = loadGuestFolders();
  const existing = docs[idx];
  const nextFolderId =
    patch.folderId !== undefined ? patch.folderId : existing.folderId;
  const nextFolder = nextFolderId
    ? folders.find((f) => f.id === nextFolderId) ?? null
    : null;

  const updated: DocumentItem = {
    ...existing,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.description !== undefined ? { description: patch.description } : {}),
    ...(patch.content !== undefined ? { content: patch.content } : {}),
    ...(patch.pdfData !== undefined ? { pdfData: patch.pdfData } : {}),
    ...(patch.mediaUrl !== undefined ? { mediaUrl: patch.mediaUrl } : {}),
    ...(patch.favorite !== undefined ? { favorite: patch.favorite } : {}),
    folderId: nextFolderId,
    folder: nextFolder
      ? { id: nextFolder.id, name: nextFolder.name, color: nextFolder.color }
      : null,
    ...(patch.tags !== undefined
      ? {
          tags: patch.tags.map((name, i) => ({
            tag: { id: `local-tag-${i}-${name}`, name },
          })),
        }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  docs[idx] = updated;
  saveGuestDocs(docs);
  return updated;
}

export function deleteGuestDoc(id: string) {
  const docs = loadGuestDocs().filter((d) => d.id !== id);
  saveGuestDocs(docs);
}

export function hasPendingGuestDocs(): boolean {
  if (typeof window === "undefined") return false;
  const raw = localStorage.getItem(GUEST_DOCS_KEY);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

export function clearGuestStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(GUEST_DOCS_KEY);
  localStorage.removeItem(GUEST_FOLDERS_KEY);
}
