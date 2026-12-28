import type {
  LivestockArchiveDocument,
  LivestockArchiveManifest,
  LivestockArchiveSearchEntry,
} from '../types/livestockArchive';

let manifestPromise: Promise<LivestockArchiveManifest> | null = null;
let searchIndexPromise: Promise<LivestockArchiveSearchEntry[]> | null = null;
const docCache = new Map<string, Promise<LivestockArchiveDocument>>();

export function loadLivestockArchiveManifest(): Promise<LivestockArchiveManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch('./data/livestock-archive/manifest.json').then((res) => {
      if (!res.ok) throw new Error('تعذر تحميل فهرس أرشيف الإنتاج الحيواني');
      return res.json() as Promise<LivestockArchiveManifest>;
    });
  }
  return manifestPromise;
}

export function loadLivestockArchiveSearchIndex(): Promise<LivestockArchiveSearchEntry[]> {
  if (!searchIndexPromise) {
    searchIndexPromise = fetch('./data/livestock-archive/searchIndex.json').then((res) => {
      if (!res.ok) throw new Error('تعذر تحميل فهرس البحث لأرشيف الإنتاج الحيواني');
      return res.json() as Promise<LivestockArchiveSearchEntry[]>;
    });
  }
  return searchIndexPromise;
}

export function loadLivestockArchiveDocument(docId: string): Promise<LivestockArchiveDocument> {
  const existing = docCache.get(docId);
  if (existing) return existing;
  const promise = fetch(`./data/livestock-archive/docs/${docId}.json`).then((res) => {
    if (!res.ok) throw new Error('تعذر تحميل الوثيقة المطلوبة من أرشيف الإنتاج الحيواني');
    return res.json() as Promise<LivestockArchiveDocument>;
  });
  docCache.set(docId, promise);
  return promise;
}
