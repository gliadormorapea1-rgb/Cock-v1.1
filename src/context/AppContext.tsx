import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ChapterImage, Manifest, ReadingPosition, ThemeMode } from '../types/encyclopedia';
import {
  invalidateChapter,
  invalidateManifest,
  loadManifest,
} from '../utils/dataLoader';
import {
  loadBookmarks,
  loadChapterPositions,
  loadFontScale,
  loadLastPosition,
  loadReadChapters,
  loadTheme,
  saveBookmarks,
  saveFontScale,
  saveReadChapters,
  saveReadingPosition,
  saveTheme,
} from '../utils/storage';

interface LightboxState {
  images: ChapterImage[];
  index: number;
}

interface AppContextValue {
  manifest: Manifest | null;
  loading: boolean;
  error: string | null;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  bookmarks: string[];
  toggleBookmark: (slug: string, title?: string) => void;
  isBookmarked: (slug: string) => boolean;
  readChapters: string[];
  markAsRead: (slug: string) => void;
  lastPosition: ReadingPosition | null;
  chapterPositions: Record<string, ReadingPosition>;
  updateReadingPosition: (pos: ReadingPosition, showFeedback?: boolean) => void;
  fontScale: number;
  changeFontScale: (delta: number) => void;
  resetFontScale: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  lightbox: LightboxState | null;
  openLightbox: (images: ChapterImage[], index: number) => void;
  closeLightbox: () => void;
  setLightboxIndex: (index: number) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  readingProgress: number;
  setReadingProgress: (pct: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [readChapters, setReadChapters] = useState<string[]>(() => loadReadChapters());
  const [lastPosition, setLastPosition] = useState<ReadingPosition | null>(() => loadLastPosition());
  const [chapterPositions, setChapterPositions] = useState<Record<string, ReadingPosition>>(() =>
    loadChapterPositions()
  );
  const [fontScale, setFontScale] = useState<number>(() => loadFontScale());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [readingProgress, setReadingProgress] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--reader-font-scale', String(fontScale));
    saveFontScale(fontScale);
  }, [fontScale]);

  useEffect(() => {
    let active = true;
    loadManifest()
      .then((data) => {
        if (active) {
          setManifest(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'حدث خطأ أثناء التحميل');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onMediaUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ chapterSlug?: string }>).detail;
      if (detail?.chapterSlug) invalidateChapter(detail.chapterSlug);
      invalidateManifest();
      loadManifest()
        .then((data) => setManifest(data))
        .catch(() => {
          // Keep the existing manifest if a refresh fails.
        });
    };
    window.addEventListener('poultry-media-updated', onMediaUpdated);
    return () => window.removeEventListener('poultry-media-updated', onMediaUpdated);
  }, []);

  // Global keyboard shortcuts (Ctrl+K or / opens Search)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !searchOpen &&
        !lightbox &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, lightbox]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : prev === 'dark' ? 'sepia' : 'light'));
  }, []);

  const toggleBookmark = useCallback(
    (slug: string, title?: string) => {
      setBookmarks((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [slug, ...prev];
        saveBookmarks(next);
        showToast(
          exists
            ? `تمت إزالة ${title ? `«${title}»` : 'الفصل'} من المفضلة`
            : `تمت إضافة ${title ? `«${title}»` : 'الفصل'} إلى المفضلة`
        );
        return next;
      });
    },
    [showToast]
  );

  const isBookmarked = useCallback((slug: string) => bookmarks.includes(slug), [bookmarks]);

  const markAsRead = useCallback((slug: string) => {
    setReadChapters((prev) => {
      if (prev.includes(slug)) return prev;
      const next = [...prev, slug];
      saveReadChapters(next);
      return next;
    });
  }, []);

  const updateReadingPosition = useCallback(
    (pos: ReadingPosition, showFeedback = false) => {
      saveReadingPosition(pos);
      setLastPosition(pos);
      setChapterPositions((prev) => ({ ...prev, [pos.slug]: pos }));
      if (showFeedback) {
        showToast(`تم حفظ موضع القراءة (${pos.scrollPercent}٪)`);
      }
    },
    [showToast]
  );

  const changeFontScale = useCallback((delta: number) => {
    setFontScale((prev) => Math.round(Math.min(1.35, Math.max(0.88, prev + delta)) * 100) / 100);
  }, []);

  const resetFontScale = useCallback(() => setFontScale(1), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((p) => !p), []);

  const openLightbox = useCallback((images: ChapterImage[], index: number) => {
    setLightbox({ images, index });
  }, []);

  const closeLightbox = useCallback(() => setLightbox(null), []);

  const setLightboxIndex = useCallback((index: number) => {
    setLightbox((prev) => {
      if (!prev) return null;
      const len = prev.images.length;
      const wrapped = ((index % len) + len) % len;
      return { ...prev, index: wrapped };
    });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      manifest,
      loading,
      error,
      theme,
      setTheme,
      toggleTheme,
      bookmarks,
      toggleBookmark,
      isBookmarked,
      readChapters,
      markAsRead,
      lastPosition,
      chapterPositions,
      updateReadingPosition,
      fontScale,
      changeFontScale,
      resetFontScale,
      sidebarOpen,
      setSidebarOpen,
      toggleSidebar,
      searchOpen,
      setSearchOpen,
      lightbox,
      openLightbox,
      closeLightbox,
      setLightboxIndex,
      toast,
      showToast,
      readingProgress,
      setReadingProgress,
    }),
    [
      manifest,
      loading,
      error,
      theme,
      toggleTheme,
      bookmarks,
      toggleBookmark,
      isBookmarked,
      readChapters,
      markAsRead,
      lastPosition,
      chapterPositions,
      updateReadingPosition,
      fontScale,
      changeFontScale,
      resetFontScale,
      sidebarOpen,
      toggleSidebar,
      searchOpen,
      lightbox,
      openLightbox,
      closeLightbox,
      setLightboxIndex,
      toast,
      showToast,
      readingProgress,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
