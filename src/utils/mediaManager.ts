import type { ChapterData, ChapterMeta, Manifest } from '../types/encyclopedia';

export interface ImageOverride {
  deleted?: boolean;
  replacementId?: string;
  caption?: string;
  sectionHeading?: string;
}

const OVERRIDES_KEY = 'poultry_enc_image_overrides';
const DB_NAME = 'poultry-encyclopedia-media';
const STORE_NAME = 'replacements';

const objectUrlCache = new Map<string, string>();

export function loadImageOverrides(): Record<string, ImageOverride> {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ImageOverride>) : {};
  } catch {
    return {};
  }
}

export function saveImageOverrides(overrides: Record<string, ImageOverride>): void {
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
}

export function getImageId(src: string): string {
  const clean = src.split('?')[0].split('#')[0].replace(/\\/g, '/');
  const file = clean.substring(clean.lastIndexOf('/') + 1);
  return file.replace(/\.[^.]+$/, '') || clean;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('تعذّر فتح مخزن الصور'));
  });
}

export async function storeReplacement(id: string, blob: Blob): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('تعذّر حفظ الصورة البديلة'));
  });
  db.close();
}

export async function deleteReplacement(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('تعذّر حذف ملف الصورة البديلة'));
  });
  db.close();
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }
}

export async function getReplacementUrl(id: string): Promise<string | null> {
  const cached = objectUrlCache.get(id);
  if (cached) return cached;

  const db = await openDb();
  const blob = await new Promise<Blob | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result as Blob | undefined);
    request.onerror = () => reject(request.error ?? new Error('تعذّر قراءة الصورة البديلة'));
  });
  db.close();
  if (!blob) return null;

  const url = URL.createObjectURL(blob);
  objectUrlCache.set(id, url);
  return url;
}

async function resolveSrc(src: string, overrides: Record<string, ImageOverride>): Promise<string> {
  const id = getImageId(src);
  const override = overrides[id];
  if (!override?.replacementId) return src;
  return (await getReplacementUrl(id)) ?? src;
}

export async function applyManifestOverrides(manifest: Manifest): Promise<Manifest> {
  const overrides = loadImageOverrides();
  const chapters = await Promise.all(
    manifest.chapters.map(async (chapter): Promise<ChapterMeta> => {
      const id = getImageId(chapter.thumbnail);
      const override = overrides[id];
      if (override?.deleted) return { ...chapter, thumbnail: '' };
      if (override?.replacementId) {
        return { ...chapter, thumbnail: (await getReplacementUrl(id)) ?? chapter.thumbnail };
      }
      return chapter;
    })
  );
  return { ...manifest, chapters };
}

export async function applyChapterOverrides(chapter: ChapterData): Promise<ChapterData> {
  const overrides = loadImageOverrides();

  const images = (
    await Promise.all(
      chapter.images
        .filter((image) => !overrides[getImageId(image.src)]?.deleted)
        .map(async (image) => {
          const id = getImageId(image.src);
          const override = overrides[id];
          if (!override) return image;
          return {
            ...image,
            src: override.replacementId ? (await getReplacementUrl(id)) ?? image.src : image.src,
            caption: override.caption ?? image.caption,
            sectionHeading: override.sectionHeading ?? image.sectionHeading,
          };
        })
    )
  );

  const deletedIds = new Set(
    chapter.images
      .filter((image) => overrides[getImageId(image.src)]?.deleted)
      .map((image) => getImageId(image.src))
  );

  const blocks = await Promise.all(
    chapter.blocks.map(async (block) => {
      if (block.type !== 'image') return block;
      const id = getImageId(block.src);
      if (deletedIds.has(id) || overrides[id]?.deleted) return null;
      const override = overrides[id];
      if (!override) return block;
      return {
        ...block,
        src: override.replacementId ? (await getReplacementUrl(id)) ?? block.src : block.src,
        caption: override.caption ?? block.caption,
        sectionHeading: override.sectionHeading ?? block.sectionHeading,
      };
    })
  );

  return {
    ...chapter,
    images,
    thumbnail: await resolveSrc(chapter.thumbnail, overrides),
    blocks: blocks.filter((block): block is NonNullable<typeof block> => block !== null),
  };
}
