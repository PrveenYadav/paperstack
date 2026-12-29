export type DocType =
  | "MARKDOWN"
  | "HTML"
  | "RICHTEXT"
  | "PDF"
  | "SHEET"
  | "SLIDE"
  | "IMAGE"
  | "PAGE"
  | "CANVAS"
  | "CODE";

export interface FolderItem {
  id: string;
  name: string;
  color: string | null;
  _count?: { documents: number };
}

export interface TagItem {
  id: string;
  name: string;
  _count?: { documents: number };
}

export interface DocumentItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  type: DocType;
  content: string;
  pdfData?: string | null;
  mediaUrl?: string | null;
  aiNotes?: string;
  favorite: boolean;
  isPublic: boolean;
  shareId: string | null;
  folderId: string | null;
  folder?: { id: string; name: string; color: string | null } | null;
  tags: { tag: { id: string; name: string } }[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedAiNote {
  id: string;
  kind: "highlights" | "structure" | "continue" | "note";
  prompt?: string;
  content: string;
  createdAt: string;
}
