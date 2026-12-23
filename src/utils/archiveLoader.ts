import type {
  ArchiveDocument,
  ArchiveGalleryItem,
  ArchiveManifest,
  ArchiveSearchEntry,
} from '../types/archive';

let manifestCache: Promise<ArchiveManifest> | null = null;
let searchCache: Promise<ArchiveSearchEntry[]> | null = null;
let galleryCache: Promise<ArchiveGalleryItem[]> | null = null;
const docCache = new Map<string, Promise<ArchiveDocument>>();

export function loadArchiveManifest(): Promise<ArchiveManifest> {
  if (!manifestCache) {
    manifestCache = fetch('./data/archive/manifest.json').then((res) => {
      if (!res.ok) throw new Error('تعذّر تحميل فهرس الأرشيف المفرّغ');
      return res.json() as Promise<ArchiveManifest>;
    });
  }
  return manifestCache;
}

export function loadArchiveSearchIndex(): Promise<ArchiveSearchEntry[]> {
  if (!searchCache) {
    searchCache = fetch('./data/archive/searchIndex.json').then((res) => {
      if (!res.ok) throw new Error('تعذّر تحميل فهرس البحث للأرشيف');
      return res.json() as Promise<ArchiveSearchEntry[]>;
    });
  }
  return searchCache;
}

export function loadArchiveGallery(): Promise<ArchiveGalleryItem[]> {
  if (!galleryCache) {
    galleryCache = fetch('./data/archive/gallery.json').then((res) => {
      if (!res.ok) throw new Error('تعذّر تحميل معرض صور الأرشيف');
      return res.json() as Promise<ArchiveGalleryItem[]>;
    });
  }
  return galleryCache;
}

export function loadArchiveDocument(docId: string): Promise<ArchiveDocument> {
  const existing = docCache.get(docId);
  if (existing) return existing;
  const p = fetch(`./data/archive/docs/${encodeURIComponent(docId)}.json`).then((res) => {
    if (!res.ok) throw new Error('تعذّر تحميل الوثيقة المفرّغة');
    return res.json() as Promise<ArchiveDocument>;
  });
  docCache.set(docId, p);
  return p;
}
