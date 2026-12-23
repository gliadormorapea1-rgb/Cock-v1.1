import type { ChapterData, Manifest, SearchEntry } from '../types/encyclopedia';
import { applyChapterOverrides, applyManifestOverrides } from './mediaManager';

let manifestPromise: Promise<Manifest> | null = null;
let searchIndexPromise: Promise<SearchEntry[]> | null = null;
const chapterCache = new Map<string, Promise<ChapterData>>();

export function loadManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetch('./data/manifest.json').then((res) => {
      if (!res.ok) throw new Error('تعذّر تحميل فهرس الموسوعة');
      return res.json() as Promise<Manifest>;
    }).then(applyManifestOverrides);
  }
  return manifestPromise;
}

export function loadChapter(slug: string): Promise<ChapterData> {
  const existing = chapterCache.get(slug);
  if (existing) return existing;
  const p = fetch(`./data/chapters/${encodeURIComponent(slug)}.json`).then((res) => {
    if (!res.ok) throw new Error(`تعذّر تحميل الفصل: ${slug}`);
    return res.json() as Promise<ChapterData>;
  }).then(applyChapterOverrides);
  p.catch(() => chapterCache.delete(slug));
  chapterCache.set(slug, p);
  return p;
}

export function invalidateManifest(): void {
  manifestPromise = null;
}

export function invalidateChapter(slug: string): void {
  chapterCache.delete(slug);
}

export function loadSearchIndex(): Promise<SearchEntry[]> {
  if (!searchIndexPromise) {
    searchIndexPromise = fetch('./data/searchIndex.json').then((res) => {
      if (!res.ok) throw new Error('تعذّر تحميل محرك البحث');
      return res.json() as Promise<SearchEntry[]>;
    });
  }
  return searchIndexPromise;
}
