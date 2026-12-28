export interface LivestockBookmark {
  id: string;
  docId: string;
  page?: number;
  title: string;
  subtitle?: string;
  url: string;
  addedAt: number;
}

const STORAGE_KEY = 'livestock_enc_bookmarks';
export const LIVESTOCK_BOOKMARKS_EVENT = 'livestock-bookmarks-change';

function notify() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LIVESTOCK_BOOKMARKS_EVENT));
  }
}

export function loadLivestockBookmarks(): LivestockBookmark[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLivestockBookmarks(items: LivestockBookmark[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    notify();
  } catch {
    // ignore storage quota errors
  }
}

export function isLivestockBookmarked(id: string): boolean {
  return loadLivestockBookmarks().some((b) => b.id === id);
}

export function toggleLivestockBookmark(
  item: Omit<LivestockBookmark, 'addedAt'>
): boolean {
  const current = loadLivestockBookmarks();
  const exists = current.some((b) => b.id === item.id);
  if (exists) {
    saveLivestockBookmarks(current.filter((b) => b.id !== item.id));
    return false;
  }
  saveLivestockBookmarks([{ ...item, addedAt: Date.now() }, ...current]);
  return true;
}

export function removeLivestockBookmark(id: string): void {
  const current = loadLivestockBookmarks();
  saveLivestockBookmarks(current.filter((b) => b.id !== id));
}

export function clearLivestockBookmarks(): void {
  saveLivestockBookmarks([]);
}
