<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/paperstack_icon.svg">
  <img alt="Paperstack logo" src="./public/paperstack_icon2.png" width="128">
</picture>

# Paperstack

### Your ideas, documents, canvases, and notes — in one beautiful workspace.

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.com/)
[![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF)](https://clerk.com/)

**Write locally without friction. Sign in to sync. Share what matters.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-paperstack--pro.vercel.app-5b5ce2?style=for-the-badge&logo=vercel&logoColor=white)](https://paperstack-pro.vercel.app)

[Overview](#-overview) · [Features](#-features) · [Quick Start](#-quick-start) · [Document Types](#-document-types) · [Configuration](#-configuration) · [Architecture](#-architecture) · [API Reference](#-api-reference) · [Troubleshooting](#-troubleshooting)

</div>

---

## 🌐 Live Deployment

Try Paperstack online:

### [**Open Paperstack Live →**](https://paperstack-pro.vercel.app)

>  The live deployment may require Clerk authentication and configured environment services for cloud documents, image uploads, and AI features.

## ✨ Overview

**Paperstack** is a local-first personal knowledge and document workspace built with **Next.js 16**, **React 19**, and **TypeScript**. It supports nine document formats, persistent cloud storage, folders, tags, favorites, public share links, image delivery, and optional Gemini-powered writing assistance.

> [!TIP]
> You can open Paperstack and start writing before connecting any service. Guest documents are stored in browser `localStorage`; signing in migrates them to your personal PostgreSQL library.

```text
┌──────────────────────────────────────────────────────────────────────┐
│  Paperstack                                                          │
├───────────────┬──────────────────────────────────────────────────────┤
│               │  Document Toolbar                                    │
│  Sidebar      ├──────────────────────┬───────────────────────────────┤
│               │                      │                               │
│  All Notes    │  Editor / Canvas     │  Preview / Reading View       │
│  Favorites    │                      │                               │
│  Shared       │  Markdown  •  HTML   │  Live Preview  •  Fullscreen  │
│  Folders      │  Docs      •  Sheets │  Table of Contents • AI       │
│  Tags         │  Slides    •  PDF    │  Share  •  Export  •  Delete  │
│               │  Images    •  Canvas │                               │
├───────────────┴──────────────────────┴───────────────────────────────┤
│  Search  •  Sort  •  Grid/List  •  Upload  •  Import/Export          │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 🧭 Features

| Area | What you can do |
| :--- | :--- |
| **Local-first guest mode** | Start immediately; documents and folders remain in browser storage until you sign in |
| **Cloud sync** | Automatically import pending guest documents into PostgreSQL after first sign-in |
| **Ten document formats** | Markdown, HTML, **Code**, rich text, PDF, spreadsheet, slides, image, Notion-style block page, and visual canvas (Excalidraw, Miro/Fabric.js, tldraw) |
| **Library organization** | Multi-term relevance search (`⌘K` / `/`) with quick-jump dropdown, collapsible **Pinned** & **Recent Library** sections, sidebar note counts, folders, favorites, and auto-cleaned tags |
| **4 full design systems** | Switch between **Publishing Desk** *(default)*, **Classic Studio**, **Bento Archive**, and **Neo Terminal** with zero-flash theme loading |
| **Flexible workspace** | Switch grid density or list mode, preview/edit/split modes, zoom, width, and focus mode |
| **Markdown authoring** | CodeMirror 6 IDE with `marked` GFM + interactive inline HTML (`<details>`/`<summary>`), `highlight.js` syntax highlighting (190+ languages), and split-view **Sync Scroll** |
| **IDE-grade Code notes** | Dedicated `CODE` format with `@codemirror/language-data` (100+ languages), smart auto-detection (incl. **TSX**/**JSX**), persistent per-note language, **VS Code shortcuts** (`Keys` menu), top-docked **Find & Replace**, and export to original extension / interactive `.html` / `.txt` |
| **HTML authoring** | Sandboxed HTML preview with code and split-view editing |
| **Rich text** | Tiptap formatting experience with links and underline support |
| **PDF & universal imports** | Drag-and-drop PDF, Image, DOCX, PPTX, code, text, binary docs, and safe Microsoft OneNote (`.one`) text extraction (videos embedded via URL) |
| **Images** | Upload through ImageKit or store an external media URL |
| **Notion-style block pages** | Slash commands (`/`), Markdown shortcuts, keyboard navigation (`Enter`, `Backspace`, `Tab`, `Ctrl+D`), syntax-highlighted code blocks, to-do progress bar, nested toggles, tables, Turn Into menu, and drag-and-drop |
| **3 visual canvas engines** | **Excalidraw** *(default, license-free)*, **Miro Board** (*Fabric.js v7* with drag & drop, sticky notes, task cards, shapes, images, templates, PNG/SVG export), and optional **tldraw** |
| **Gemini AI & saved notes** | Auth-gated AI highlights, restructuring, drafting, and Q&A — auto-saved per document (`aiNotes`) with multi-line Markdown notes, delete confirmation modals, and format-aware append/apply |
| **Public sharing** | Publish cloud documents through read-only share links |
| **Backup tools** | Export and restore the library in JSON form |
| **Fast UX & caching** | Hover route prefetching, instant top progress bar, App Router skeletons, double-click locks, memoized seeding, and private `stale-while-revalidate` API caching |
| **Responsive UI** | Adaptive desktop, tablet, and mobile headers, bottom docks, and modals |

<details>
<summary><strong>🔎 Explore the library workflow</strong></summary>

1. Open the library and choose a document type.
2. Enter a title, optional description, folder, and comma-separated tags.
3. Create the document and open it in the workspace.
4. Use **Preview**, **Edit**, or **Split** depending on the format.
5. Autosave updates the document in the cloud or browser.
6. Favorite, pin, tag, search, move, duplicate, or share the document.

</details>

<details>
<summary><strong>🖼️ Explore a document workspace</strong></summary>

| Control | Purpose |
| :--- | :--- |
| **Preview** | Read the rendered or visual representation |
| **Edit** | Open the format-specific editor |
| **Split** | Edit and preview side-by-side |
| **Zoom** | Adjust reading size, from **70%** to **160%** |
| **Width** | Choose standard, wide, or full workspace width |
| **Focus** | Hide surrounding UI for distraction-free reading |
| **Table of contents** | Jump to headings in supported documents |
| **AI** | Open Gemini actions for the current document |
| **Share** | Enable or disable public access |
| **Export** | Copy content, print, or download available formats |

</details>

---

## 🚀 Quick Start

### Requirements

| Requirement | Minimum/Recommended |
| :--- | :--- |
| Node.js | 20 LTS or newer |
| npm | Included with Node.js |
| PostgreSQL | Neon PostgreSQL recommended |
| Clerk account | Required for cloud and signed-in features |
| Gemini API key | Optional |
| ImageKit account | Optional |

### 1. Clone and enter the project

```powershell
git clone <your-repository-url>
cd paperstack
```

### 2. Install dependencies

```powershell
npm install
```

### 3. Create the environment file

```powershell
Copy-Item .env.example .env
```

Open `.env` and complete at least `DATABASE_URL`, the Clerk keys, and the Clerk sign-in routes. ImageKit and Gemini are optional.

### 4. Prepare Prisma

```powershell
npx prisma generate
npx prisma db push
```

Use `npx prisma migrate dev --name init` instead of `db push` when you want a migration history.

### 5. Start the development server

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Sign in

Create or sign in through Clerk, or remain in guest mode to keep documents in `localStorage`.

> [!IMPORTANT]
> Guest documents are browser-local and can be lost if browser storage is cleared. Sign in to migrate them to the database-backed cloud library.

---

## 🧩 Configuration

### Environment variables

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `DATABASE_URL` | **Yes** for cloud mode | PostgreSQL/Neon connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | **Yes** for auth | Public Clerk key |
| `CLERK_SECRET_KEY` | **Yes** for auth | Server-side Clerk secret |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Recommended | Clerk sign-in route, typically `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Recommended | Clerk sign-up route, typically `/sign-up` |
| `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY` | Optional | ImageKit public key |
| `IMAGEKIT_PRIVATE_KEY` | Optional | Server-side ImageKit private key |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | Optional | ImageKit delivery endpoint |
| `GEMINI_API_KEY` | Optional | Enables auth-gated Gemini AI actions |
| `NEXT_PUBLIC_TLDRAW_LICENSE_KEY` | Optional | License key if using the optional tldraw canvas engine in production (Excalidraw & Miro Board need no key) |

Example:

```dotenv
DATABASE_URL="postgresql://..."

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
CLERK_SECRET_KEY="sk_..."
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"

NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY="public_..."
IMAGEKIT_PRIVATE_KEY="private_..."
NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT="https://ik.imagekit.io/..."

GEMINI_API_KEY="..."
```

### Clerk setup

1. Create a Clerk application.
2. Copy the publishable key and secret key into `.env`.
3. Keep `/sign-in` and `/sign-up` configured as shown in `.env.example`.
4. Restart the development server after changing environment variables.

### PostgreSQL setup

Paperstack is designed for **Neon PostgreSQL** but can use other PostgreSQL connections supported by Prisma.

1. Create a PostgreSQL database.
2. Set `DATABASE_URL` to its connection string.
3. Generate the client:

   ```powershell
   npx prisma generate
   ```

4. Create the schema:

   ```powershell
   npx prisma db push
   ```

Neon connections are routed through the Neon WebSocket adapter in [src/lib/prisma.ts](./src/lib/prisma.ts).

### ImageKit setup

ImageKit enables browser uploads for image documents.

1. Create an ImageKit account and public endpoint.
2. Add all three ImageKit variables.
3. Restart the app.
4. Upload an image from the library or document creation flow.

Without ImageKit credentials, the app reports that media configuration is unavailable and image uploads cannot proceed.

### Gemini AI setup

Gemini actions are optional and are routed through `POST /api/ai`.

1. Generate a Gemini API key.
2. Set `GEMINI_API_KEY`.
3. Open a Markdown, rich text, HTML, or other text-oriented document.
4. Choose an action:
   - **Highlights** — extract key points and suggested tags
   - **Structure** — rewrite content into organized Markdown
   - **Continue** — extend the note
   - **Draft** — create a complete note from a prompt

The API uses a 60-second sliding window limited to **15 requests per key or IP**.

---

## 📚 Document Types

| Type | Icon | Editor / viewer | Creation default |
| :--- | :--- | :--- | :--- |
| `MARKDOWN` | 📝 | CodeMirror + live Markdown preview | Heading and starter text |
| `HTML` | `<>` | CodeMirror + sandboxed iframe preview | Complete HTML starter page |
| `RICHTEXT` | ✍️ | Tiptap rich text editor | Formatted heading and paragraph |
| `PDF` | 📄 | PDF iframe viewer and print workflow | Printable rich-text content |
| `SHEET` | 📊 | Editable table grid | Starter rows and columns |
| `SLIDE` | 🎞️ | Markdown slide viewer | Presentation outline |
| `IMAGE` | 🖼️ | Image zoom/viewer | ImageKit upload or media URL |
| `PAGE` | 🧱 | Block page editor | Empty block page |
| `CANVAS` | 🎨 | **Excalidraw** *(default)*, **Miro Board** (Fabric.js v7), or **tldraw** | Engine-tagged canvas JSON (exports interactive pan/zoom HTML) |
| `CODE` | 💻 | CodeMirror 6 IDE (100+ languages, VS Code shortcuts, Find & Replace) | Raw code with auto-detected language (incl. TSX/JSX) |

<details>
<summary><strong>📝 Markdown</strong></summary>

- Syntax-highlighted CodeMirror editing
- Live HTML preview
- Tables, lists, code blocks, quotes, links, and headings
- Document table of contents
- Adjustable preview zoom and split width

</details>

<details>
<summary><strong>`&lt;&gt;` HTML</strong></summary>

- Full HTML editing in CodeMirror
- Sandboxed live preview
- Split, preview, and edit modes
- Public sharing preserves the HTML page in a sandboxed iframe

</details>

<details>
<summary><strong>✍️ Rich Text</strong></summary>

- Tiptap editor
- Headings and paragraphs
- Bold, italic, underline, lists, links, and block formatting
- Useful for meeting notes, briefs, projects, and articles

</details>

<details>
<summary><strong>📊 Sheets</strong></summary>

- Spreadsheet-style rows and columns
- Editable cells
- JSON-based persistent document content
- Readable public-share rendering

</details>

<details>
<summary><strong>🎞️ Slides</strong></summary>

- Markdown-based slide source
- Slide separator: `---`
- Slide preview with title and list parsing
- Import from `.pptx`, where slide text is converted into Markdown

</details>

<details>
<summary><strong>🧱 Block Pages</strong></summary>

- Block-based Notion-style authoring
- Supported blocks include headings, lists, quotes, code, checks, dividers, and paragraphs
- Read-only public share rendering

</details>

<details>
<summary><strong>🎨 tldraw Canvases</strong></summary>

- Shapes, text, drawings, selections, and visual diagrams
- Canvas state persisted as document content
- Read-only rendering for public share links
- Dynamically loaded for faster initial library rendering

</details>

---

## 🗂️ Organization

### Folders

- Create folders with a name and color
- Move documents between folders
- Filter the library by folder
- Show documents without a folder using **No Folder**
- Delete folders through the folder manager

### Tags

- Enter tags as comma-separated values
- Filter the library by tag
- Add or replace tags in the document workspace
- Tags are unique per user and name

### Favorites and pins

- Mark documents as favorites for the Favorites filter
- Pin documents locally for quick priority
- Sort by last updated, title, or document type

### Views

- 2-column grid
- 3-column grid
- 4-column grid
- Compact list
- Search across title, description, and content

### Backup and restore

Paperstack can export a JSON backup and later import that backup into a signed-in cloud account.

```json
[
  {
    "title": "Example note",
    "description": "Optional description",
    "type": "MARKDOWN",
    "content": "# Example",
    "favorite": false
  }
]
```

Guest documents may also sync automatically on the first successful sign-in through `/api/documents/import`.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    U[Browser / User] --> CL[Clerk Authentication]
    U --> WA[Next.js App Router]

    WA --> LA[Library UI]
    WA --> WS[Document Workspace]
    WA --> SH[Public Share Page]

    LA -->|Guest| LS[(localStorage)]
    LA -->|Signed in| API[Authenticated API Routes]
    WS -->|Signed in| API

    API --> PM[Prisma Client]
    PM --> PG[(PostgreSQL / Neon)]

    WA --> IK[ImageKit Upload API]
    WA --> AI[Gemini AI API]

    CL --> API
    IK --> IM[ImageKit CDN]
    AI --> GM[Gemini API]
```

### Tech stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16 App Router |
| UI | React 19 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 and CSS variables |
| Authentication | Clerk |
| Database | PostgreSQL / Neon |
| ORM | Prisma 6 with generated client |
| Markdown/HTML/Code | CodeMirror 6 (`@codemirror/language-data`), `marked`, `highlight.js` |
| Rich text | Tiptap |
| Canvas | Excalidraw (default), Fabric.js v7 (Miro Board), and optional tldraw |
| Image delivery | ImageKit |
| AI | Google Gemini API |
| Document imports | Mammoth and JSZip |
| PDF workflow | Browser iframe and print APIs |

### Project structure

```text
paperstack/
├── prisma/
│   └── schema.prisma          # Database models and document enums
├── public/                    # Icons and static assets
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ai/            # Gemini assistant route
│   │   │   ├── documents/     # Document CRUD, PDF, and import
│   │   │   ├── folders/       # Folder CRUD
│   │   │   ├── tags/          # Tag listing
│   │   │   └── imagekit/      # ImageKit auth
│   │   ├── doc/[id]/          # Signed-in and guest document workspace
│   │   ├── share/[shareId]/   # Public read-only sharing
│   │   ├── sign-in/           # Clerk sign-in
│   │   └── sign-up/           # Clerk sign-up
│   ├── components/
│   │   ├── LibraryApp.tsx     # Library and navigation
│   │   ├── Workspace.tsx      # Document workspace
│   │   ├── CodeEditor.tsx     # Markdown and HTML editor
│   │   ├── RichTextEditor.tsx # Tiptap editor
│   │   ├── SheetEditor.tsx
│   │   ├── SlideViewer.tsx
│   │   ├── NotionPageEditor.tsx
│   │   ├── CanvasEditor.tsx   # Unified Excalidraw / Miro / tldraw switcher
│   │   ├── ExcalidrawCanvas.tsx
│   │   ├── MiroBoard.tsx      # Fabric.js v7 infinite board
│   │   └── TldrawCanvas.tsx
│   ├── lib/
│   │   ├── localStore.ts      # Guest storage
│   │   ├── prisma.ts          # Database connection
│   │   ├── seed.ts            # Starter documents
│   │   ├── officeParser.ts    # DOCX/PPTX import
│   │   └── imagekit.ts        # Image upload client
│   └── types/
│       └── paperstack.ts      # Shared UI types
├── .env.example
├── package.json
└── next.config.ts
```

---

## 🗄️ Data Model

```mermaid
erDiagram
    Folder ||--o{ Document : contains
    Document ||--o{ DocumentTag : has
    Tag ||--o{ DocumentTag : labels

    Folder {
        string id PK
        string userId
        string name
        string color
        datetime createdAt
        datetime updatedAt
    }

    Document {
        string id PK
        string userId
        string title
        string description
        enum type
        string content
        string pdfData
        string mediaUrl
        string aiNotes
        boolean favorite
        boolean isPublic
        string shareId
        string folderId FK
        datetime createdAt
        datetime updatedAt
    }

    Tag {
        string id PK
        string userId
        string name
        datetime createdAt
    }

    DocumentTag {
        string documentId FK
        string tagId FK
    }
```

### Document types

The `DocType` enum supports:

```text
MARKDOWN  HTML  RICHTEXT  PDF  SHEET  SLIDE  IMAGE  PAGE  CANVAS  CODE
```

All content is stored as text or serialized data:

- Markdown and HTML source
- Tiptap rich HTML
- Sheet cell data
- Slide Markdown
- Block page JSON or serialized block data
- tldraw canvas JSON
- PDF data URL
- Image media URL

---

## 🔌 API Reference

> All document, folder, tag, and media routes require Clerk authentication unless explicitly listed otherwise.

| Method | Route | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/documents` | List documents with type, folder, tag, favorite, and search filters |
| `POST` | `/api/documents` | Create a document |
| `GET` | `/api/documents/:id` | Read one owned document |
| `PATCH` | `/api/documents/:id` | Update document metadata or content |
| `DELETE` | `/api/documents/:id` | Delete a document |
| `POST` | `/api/documents/import` | Import guest/library documents |
| `GET` | `/api/documents/:id/pdf` | Read PDF data for a document |
| `GET` | `/api/folders` | List folders |
| `POST` | `/api/folders` | Create a folder |
| `PATCH` | `/api/folders/:id` | Update a folder |
| `DELETE` | `/api/folders/:id` | Delete a folder |
| `GET` | `/api/tags` | List tags and document counts |
| `POST` | `/api/ai` | Run a Gemini-assisted writing action |
| `GET` | `/api/imagekit/auth` | Obtain a short-lived ImageKit upload signature |

### Example: create a Markdown document

```powershell
curl -X POST http://localhost:3000/api/documents ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Meeting Notes\",\"type\":\"MARKDOWN\",\"content\":\"# Meeting Notes\",\"tags\":[\"work\",\"meeting\"]}"
```

> [!NOTE]
> API calls made outside the browser must use a valid Clerk session. Local development from an authenticated page is the simplest workflow.

### Public sharing

Cloud documents can receive a unique `shareId` and become publicly readable when `isPublic` is enabled.

```text
/share/<shareId>
```

Public sharing is read-only. The share route verifies both the share ID and `isPublic` state before rendering a document.

---

## 🧪 Local Development

### Available scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

### Recommended verification

```powershell
npm run lint
npm run build
npm run start
```

### Development checklist

- [ ] `.env` contains a valid database connection
- [ ] Clerk keys are configured
- [ ] Prisma client is generated
- [ ] Database schema is pushed or migrated
- [ ] Sign-in and sign-up routes load successfully
- [ ] Guest starter documents appear before authentication
- [ ] Signed-in starter documents appear after first database request
- [ ] Every document type opens in the workspace
- [ ] Public sharing works from a signed-in document
- [ ] Optional ImageKit and Gemini integrations are verified separately

---

## 🔐 Security and Privacy

- Document APIs require an authenticated Clerk `userId`.
- Database queries are scoped by the signed-in user.
- Public sharing requires both a unique share ID and the public flag.
- HTML shares render in a sandboxed iframe.
- Gemini requests are rate-limited and content is limited before being sent to the provider.
- API keys and private credentials belong in server or environment configuration.
- Browser guest documents are stored unencrypted in `localStorage`.

> [!CAUTION]
> Do not commit `.env`, database credentials, Clerk secrets, ImageKit private keys, or Gemini keys to Git.

---

## 🛠️ Troubleshooting

<details>
<summary><strong>❌ The app starts but database requests fail</strong></summary>

1. Confirm `DATABASE_URL` exists in `.env`.
2. Run `npx prisma generate`.
3. Run `npx prisma db push`.
4. Restart `npm run dev`.
5. If using Neon, confirm the connection string points to a valid Neon database.

</details>

<details>
<summary><strong>❌ Clerk sign-in or sign-up does not load</strong></summary>

1. Verify both Clerk keys.
2. Verify `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`.
3. Verify `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`.
4. Restart the server after `.env` changes.
5. Confirm the Clerk application domain allows `localhost`.

</details>

<details>
<summary><strong>❌ Guest documents do not sync after sign-in</strong></summary>

1. Confirm the database APIs return successfully.
2. Confirm `/api/documents/import` is reachable.
3. Check the browser console for API errors.
4. Keep at least one guest document in browser storage before signing in.

</details>

<details>
<summary><strong>❌ Gemini actions return 503 or 429</strong></summary>

- `503` means `GEMINI_API_KEY` is missing or invalid.
- `401` means you are signed out (Gemini AI is available to authenticated users only).
- `429` means the in-memory 15-request-per-minute limit was reached.
- Wait for the reported retry period, or restart the server to reset the in-memory limiter.

</details>

<details>
<summary><strong>❌ Image uploads are unavailable</strong></summary>

1. Set all three ImageKit environment variables.
2. Restart the development server.
3. Confirm the signed-in user can reach `/api/imagekit/auth`.
4. Verify that the ImageKit public key and endpoint belong to the same account.

</details>

<details>
<summary><strong>❌ Prisma reports that the generated client is missing or stale</strong></summary>

```powershell
npx prisma generate
npm run build
```

If the schema changed, also run:

```powershell
npx prisma db push
```

</details>

<details>
<summary><strong>❌ Prisma reports `EPERM: operation not permitted` on Windows during `npm run build` or `prisma generate`</strong></summary>

On Windows, a running `npm run dev` server keeps `node_modules\.prisma\client\query_engine-windows.dll.node` locked in memory. Stop `npm run dev` (`Ctrl+C`), then run `npm run build` (or run `npx next build` directly while `dev` is running). This does not occur on Linux/Vercel builds.

</details>

<details>
<summary><strong>❌ A OneNote (`.one`), DOCX, or PPTX import looks incomplete</strong></summary>

- DOCX conversion uses Mammoth and returns HTML.
- PPTX conversion extracts slide text and may not preserve images, complex layouts, animations, or embedded media.
- Microsoft OneNote (`.one`, `.onetoc2`, `.onepkg`) is a closed proprietary binary format; Paperstack safely extracts readable UTF-16LE/UTF-8 text into a Rich Text document. For exact visual fidelity, export from OneNote via **File → Export → PDF / Word (.docx) / Single File Web Page (.html)**.

</details>

<details>
<summary><strong>❌ Clearing browser storage removes guest documents</strong></summary>

This is expected for guest mode. Export or sign in and sync the documents before clearing browser data.

</details>

---

## 🤝 Contributing

Contributions are welcome. Before submitting a change:

1. Fork or create a focused feature branch.
2. Keep changes specific to a single workflow or bug.
3. Follow existing Next.js App Router conventions.
4. Keep Clerk authentication and user-ID scoping intact.
5. Preserve guest and signed-in behavior.
6. Run:

   ```powershell
   npm run lint
   npm run build
   ```

7. Review the database migration when changing `prisma/schema.prisma`.
8. Avoid committing generated local artifacts or secrets.

---

## 📋 Frequently Asked Questions

<details>
<summary><strong>Do I need to sign in to use Paperstack?</strong></summary>

No. Guest mode is available and stores starter documents and user-created documents in browser `localStorage`.

</details>

<details>
<summary><strong>How does cloud sync work?</strong></summary>

On first sign-in, pending guest documents are sent to `/api/documents/import`. After import succeeds, guest storage is cleared and subsequent updates use the PostgreSQL-backed API.

</details>

<details>
<summary><strong>Can I create a document offline?</strong></summary>

Guest documents work in the browser. Signed-in cloud documents require API connectivity for persistence.

</details>

<details>
<summary><strong>Can shared documents be edited?</strong></summary>

No. Public share pages are read-only.

</details>

<details>
<summary><strong>Is every integration required?</strong></summary>

No. The core app can run in guest mode. Clerk, PostgreSQL, ImageKit, and Gemini add cloud, media, and AI capabilities.

</details>

<details>
<summary><strong>Where are files and backups stored?</strong></summary>

- Guest data: browser `localStorage`
- Cloud documents: PostgreSQL
- Uploaded images: ImageKit
- JSON library backups: downloaded by the browser

</details>

---

<div align="center">

**Paperstack**

*Capture it. Organize it. Make it yours.*

Built with Next.js, React, PostgreSQL, Clerk, Prisma, CodeMirror, Tiptap, Excalidraw, Fabric.js, tldraw, ImageKit, etc.

</div>
