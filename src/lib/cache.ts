import { DocumentItem, FolderItem, TagItem } from "@/types/paperstack";

interface LibraryCache {
  docs: DocumentItem[] | null;
  folders: FolderItem[] | null;
  tags: TagItem[] | null;
  docById: Record<string, DocumentItem>;
}

export const clientCache: LibraryCache = {
  docs: null,
  folders: null,
  tags: null,
  docById: {},
};

export function cacheDocument(doc: DocumentItem) {
  clientCache.docById[doc.id] = doc;
  if (clientCache.docs) {
    const idx = clientCache.docs.findIndex((d) => d.id === doc.id);
    if (idx >= 0) {
      clientCache.docs[idx] = doc;
    } else {
      clientCache.docs = [doc, ...clientCache.docs];
    }
  }
}

export function removeCachedDocument(id: string) {
  delete clientCache.docById[id];
  if (clientCache.docs) {
    clientCache.docs = clientCache.docs.filter((d) => d.id !== id);
  }
}
