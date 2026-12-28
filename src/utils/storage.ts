import type { ReadingPosition, ThemeMode } from '../types/encyclopedia';

const KEYS = {
  theme: 'poultry_enc_theme',
  bookmarks: 'poultry_enc_bookmarks',
  readChapters: 'poultry_enc_read_chapters',
  lastPosition: 'poultry_enc_last_position',
  chapterPositions: 'poultry_enc_chapter_positions',
  fontScale: 'poultry_enc_font_scale',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'light' || saved === 'dark' || saved === 'sepia') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadBookmarks(): string[] {
  return readJson<string[]>(KEYS.bookmarks, []);
}

export function saveBookmarks(slugs: string[]): void {
  writeJson(KEYS.bookmarks, slugs);
}

export function loadReadChapters(): string[] {
  return readJson<string[]>(KEYS.readChapters, []);
}

export function saveReadChapters(slugs: string[]): void {
  writeJson(KEYS.readChapters, slugs);
}

export function loadLastPosition(): ReadingPosition | null {
  return readJson<ReadingPosition | null>(KEYS.lastPosition, null);
}

export function loadChapterPositions(): Record<string, ReadingPosition> {
  return readJson<Record<string, ReadingPosition>>(KEYS.chapterPositions, {});
}

export function saveReadingPosition(pos: ReadingPosition): void {
  writeJson(KEYS.lastPosition, pos);
  const all = loadChapterPositions();
  all[pos.slug] = pos;
  writeJson(KEYS.chapterPositions, all);
}

export function loadFontScale(): number {
  const val = readJson<number>(KEYS.fontScale, 1);
  return Math.min(1.35, Math.max(0.88, val));
}

export function saveFontScale(scale: number): void {
  writeJson(KEYS.fontScale, scale);
}
