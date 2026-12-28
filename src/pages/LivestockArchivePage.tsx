import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  FileText,
  BookOpen,
  ExternalLink,
  Download,
  FileSearch,
  Bookmark,
} from 'lucide-react';
import type {
  LivestockArchiveManifest,
  LivestockArchiveSearchEntry,
  LivestockArchiveDocSummary,
} from '../types/livestockArchive';
import {
  loadLivestockArchiveManifest,
  loadLivestockArchiveSearchIndex,
} from '../utils/livestockArchiveLoader';
import {
  LIVESTOCK_PDF_CATEGORIES,
  LIVESTOCK_PDF_CATEGORY_MAP,
  LIVESTOCK_PDF_LIBRARY,
  type LivestockPdfCategoryKey,
} from '../data/livestockPdfLibrary';
import {
  normalizeArabic,
  formatNumber,
  highlightTextParts,
} from '../utils/arabic';
import {
  loadLivestockBookmarks,
  toggleLivestockBookmark,
  LIVESTOCK_BOOKMARKS_EVENT,
} from '../utils/livestockFavorites';

type ArchiveTab = 'docs' | 'search';

const QUICK_TERMS = [
  'البروسيلا',
  'الحمى القلاعية',
  'التهاب الضرع',
  'الكرش',
  'اللكمة',
  'النفاخ',
  'VFA',
  'Rumen',
];

function renderHighlighted(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const parts = highlightTextParts(text, query);
  return parts.map((p, idx) =>
    p.hit ? (
      <mark key={idx} className="search-mark">
        {p.text}
      </mark>
    ) : (
      <React.Fragment key={idx}>{p.text}</React.Fragment>
    )
  );
}

function buildSnippet(
  snippet: string,
  normText: string,
  query: string
): string {
  const qNorm = normalizeArabic(query).trim();
  if (!qNorm || !snippet) return snippet;
  if (normalizeArabic(snippet).includes(qNorm)) return snippet;
  const idx = normText.indexOf(qNorm);
  if (idx === -1) return snippet;
  const start = Math.max(0, idx - 60);
  const end = Math.min(normText.length, idx + qNorm.length + 120);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < normText.length ? '…' : '';
  return `${prefix}${snippet}${snippet.endsWith('…') ? '' : suffix}`;
}

export interface LivestockArchivePageProps {
  embedded?: boolean;
}

export default function LivestockArchivePage({
  embedded = false,
}: LivestockArchivePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'search' ? 'search' : 'docs';
  const initialQuery = searchParams.get('q') || '';
  const initialCat = (searchParams.get('cat') || 'all') as
    | 'all'
    | LivestockPdfCategoryKey;

  const [tab, setTab] = useState<ArchiveTab>(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const [activeCat, setActiveCat] = useState<'all' | LivestockPdfCategoryKey>(
    initialCat
  );
  const [selectedDocId, setSelectedDocId] = useState<string>('all');

  const [manifest, setManifest] = useState<LivestockArchiveManifest | null>(
    null
  );
  const [searchIndex, setSearchIndex] = useState<
    LivestockArchiveSearchEntry[] | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [indexLoading, setIndexLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] =
    useState<LivestockArchiveDocSummary | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(
    () => new Set(loadLivestockBookmarks().map((b) => b.id))
  );

  useEffect(() => {
    const sync = () =>
      setBookmarkedIds(new Set(loadLivestockBookmarks().map((b) => b.id)));
    window.addEventListener(LIVESTOCK_BOOKMARKS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LIVESTOCK_BOOKMARKS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadLivestockArchiveManifest()
      .then((data) => {
        if (!alive) return;
        setManifest(data);
        setError(null);
      })
      .catch(() => {
        if (!alive) return;
        setError('تعذّر تحميل أرشيف الإنتاج الحيواني حالياً.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== 'search' && !query.trim()) return;
    if (searchIndex) return;
    let alive = true;
    setIndexLoading(true);
    loadLivestockArchiveSearchIndex()
      .then((entries) => {
        if (!alive) return;
        setSearchIndex(entries);
      })
      .catch(() => {
        if (!alive) return;
        setSearchIndex([]);
      })
      .finally(() => {
        if (alive) setIndexLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [tab, query, searchIndex]);

  useEffect(() => {
    if (!previewDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewDoc]);

  const pdfMetaByUrl = useMemo(() => {
    const map = new Map<string, (typeof LIVESTOCK_PDF_LIBRARY)[number]>();
    for (const item of LIVESTOCK_PDF_LIBRARY) {
      map.set(item.fileUrl, item);
    }
    return map;
  }, []);

  const filteredDocs = useMemo(() => {
    if (!manifest) return [];
    const qNorm = normalizeArabic(query).trim();
    return manifest.documents.filter((doc) => {
      if (
        activeCat !== 'all' &&
        doc.category !== activeCat &&
        !doc.categories.includes(activeCat)
      ) {
        return false;
      }
      if (selectedDocId !== 'all' && doc.id !== selectedDocId) return false;
      if (!qNorm) return true;
      const hay = normalizeArabic(
        `${doc.title} ${doc.titleEn} ${doc.category} ${doc.categories.join(' ')}`
      );
      return hay.includes(qNorm);
    });
  }, [manifest, activeCat, selectedDocId, query]);

  const searchResults = useMemo(() => {
    if (!searchIndex) return [];
    const qNorm = normalizeArabic(query).trim();
    if (!qNorm) return [];
    const terms = qNorm.split(/\s+/).filter(Boolean);
    return searchIndex
      .filter((entry) => {
        if (
          activeCat !== 'all' &&
          entry.category !== activeCat &&
          !entry.categories.includes(activeCat)
        ) {
          return false;
        }
        if (selectedDocId !== 'all' && entry.docId !== selectedDocId) {
          return false;
        }
        const hay = entry.normText;
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 120);
  }, [searchIndex, query, activeCat, selectedDocId]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim() && tab === 'docs' && manifest) {
      // keep user in control; only auto-switch if clicking a quick term or search tab
    }
    if (!embedded) {
      const next = new URLSearchParams(searchParams);
      if (val.trim()) next.set('q', val);
      else next.delete('q');
      setSearchParams(next, { replace: true });
    }
  };

  const handleQuickTerm = (term: string) => {
    setQuery(term);
    setTab('search');
    if (!embedded) {
      const next = new URLSearchParams(searchParams);
      next.set('tab', 'search');
      next.set('q', term);
      setSearchParams(next, { replace: true });
    }
  };

  const handleTabChange = (nextTab: ArchiveTab) => {
    setTab(nextTab);
    if (!embedded) {
      const next = new URLSearchParams(searchParams);
      next.set('tab', nextTab);
      setSearchParams(next, { replace: true });
    }
  };

  const handleCatChange = (cat: 'all' | LivestockPdfCategoryKey) => {
    setActiveCat(cat);
    if (!embedded) {
      const next = new URLSearchParams(searchParams);
      if (cat === 'all') next.delete('cat');
      else next.set('cat', cat);
      setSearchParams(next, { replace: true });
    }
  };

  const handleToggleBookmark = (doc: LivestockArchiveDocSummary) => {
    const id = `doc:${doc.id}`;
    toggleLivestockBookmark({
      id,
      docId: doc.id,
      title: doc.title,
      subtitle: `${formatNumber(doc.numPages)} صفحة · ${formatNumber(doc.wordCount)} كلمة`,
      url: `/livestock/archive/${doc.id}`,
    });
  };

  const catInfo = (key: string) =>
    LIVESTOCK_PDF_CATEGORY_MAP[key as LivestockPdfCategoryKey] || {
      label: key,
      badgeClass: 'badge-core',
    };

  if (loading) {
    return (
      <div className={embedded ? 'center-state py-12' : 'page-container center-state'}>
        <div className="spinner" />
        <p>جاري تحميل أرشيف الإنتاج الحيواني المفرّغ…</p>
      </div>
    );
  }

  if (error || !manifest) {
    return (
      <div className={embedded ? 'library-empty' : 'page-container center-state'}>
        <FileSearch size={32} />
        <p>{error || 'الأرشيف غير متاح حالياً.'}</p>
      </div>
    );
  }

  return (
    <div className={embedded ? '' : 'page-container'}>
      <section className="hero-card library-hero">
        <div className="hero-kicker">
          <FileSearch size={15} />
          <span>أرشيف الإنتاج الحيواني المفرّغ</span>
        </div>
        <h1 className="hero-title">
          {embedded
            ? 'تفريغ مراجع الإنتاج الحيواني والبحث فيها'
            : manifest.title}
        </h1>
        <p className="hero-subtitle">{manifest.subtitle}</p>

        <div className="library-search-wrap">
          <Search size={18} className="library-search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                handleTabChange('search');
              }
            }}
            placeholder="ابحث داخل نصوص المراجع التسعة (مثال: البروسيلا، الكرش، VFA، الحمى القلاعية)…"
            className="library-search-input"
            aria-label="البحث في أرشيف الإنتاج الحيواني"
          />
          {query && (
            <button
              type="button"
              className="library-search-clear"
              onClick={() => handleQueryChange('')}
              aria-label="مسح البحث"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="archive-quick-terms">
          <span className="archive-quick-label">بحث سريع:</span>
          {QUICK_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              className="archive-quick-chip whitespace-nowrap shrink-0"
              onClick={() => handleQuickTerm(term)}
            >
              {term}
            </button>
          ))}
        </div>

        <div className="hero-stats-grid library-stats-grid">
          <div className="hero-stat">
            <span className="hero-stat-num tabular-nums">
              {formatNumber(manifest.stats.documents)}
            </span>
            <span className="hero-stat-label">مرجع مفرّغ</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-num tabular-nums">
              {formatNumber(manifest.stats.pages)}
            </span>
            <span className="hero-stat-label">صفحة مفهرسة</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-num tabular-nums">
              {formatNumber(manifest.stats.words)}
            </span>
            <span className="hero-stat-label">كلمة قابلة للبحث</span>
          </div>
        </div>
      </section>

      <div className="archive-tabs-bar" role="tablist" aria-label="عرض الأرشيف">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'docs'}
          className={`archive-tab-btn whitespace-nowrap shrink-0 ${tab === 'docs' ? 'active' : ''}`}
          onClick={() => handleTabChange('docs')}
        >
          <BookOpen size={16} />
          <span>الوثائق المفرّغة ({formatNumber(filteredDocs.length)})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'search'}
          className={`archive-tab-btn whitespace-nowrap shrink-0 ${tab === 'search' ? 'active' : ''}`}
          onClick={() => handleTabChange('search')}
        >
          <Search size={16} />
          <span>
            البحث داخل النصوص
            {query.trim() && searchIndex
              ? ` (${formatNumber(searchResults.length)})`
              : ''}
          </span>
        </button>
        <Link
          to="/livestock/favorites"
          className="archive-tab-btn whitespace-nowrap shrink-0"
          style={{ marginInlineStart: 'auto' }}
        >
          <Bookmark size={15} />
          <span>المحفوظات ({formatNumber(bookmarkedIds.size)})</span>
        </Link>
      </div>

      <div className="archive-filters-row">
        <div className="filter-bar">
          <button
            type="button"
            className={`filter-chip whitespace-nowrap shrink-0 ${activeCat === 'all' ? 'active' : ''}`}
            onClick={() => handleCatChange('all')}
          >
            الكل ({formatNumber(manifest.documents.length)})
          </button>
          {LIVESTOCK_PDF_CATEGORIES.map((cat) => {
            const count = manifest.documents.filter(
              (d) =>
                d.category === cat.key || d.categories.includes(cat.key)
            ).length;
            return (
              <button
                key={cat.key}
                type="button"
                className={`filter-chip whitespace-nowrap shrink-0 ${activeCat === cat.key ? 'active' : ''}`}
                onClick={() => handleCatChange(cat.key)}
              >
                {cat.label} ({formatNumber(count)})
              </button>
            );
          })}
        </div>

        <select
          className="archive-doc-select"
          value={selectedDocId}
          onChange={(e) => setSelectedDocId(e.target.value)}
          aria-label="تصفية حسب المرجع"
        >
          <option value="all">جميع المراجع</option>
          {manifest.documents.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.order}. {doc.title}
            </option>
          ))}
        </select>
      </div>

      {tab === 'docs' ? (
        filteredDocs.length === 0 ? (
          <div className="library-empty">
            <FileSearch size={32} />
            <p>لا توجد وثائق مطابقة للتصفية الحالية.</p>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setQuery('');
                handleCatChange('all');
                setSelectedDocId('all');
              }}
            >
              إعادة ضبط التصفية
            </button>
          </div>
        ) : (
          <div className="archive-docs-grid">
            {filteredDocs.map((doc) => {
              const cat = catInfo(doc.category);
              const meta = pdfMetaByUrl.get(doc.pdfUrl);
              const isSaved = bookmarkedIds.has(`doc:${doc.id}`);
              return (
                <article key={doc.id} className="archive-doc-card">
                  <div className="archive-doc-cover">
                    <div className="archive-doc-cover-placeholder">
                      <FileText size={32} />
                      <span className="tabular-nums">
                        مرجع #{formatNumber(doc.order)}
                      </span>
                    </div>
                  </div>
                  <div className="archive-doc-body">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        {cat.label} · {formatNumber(doc.numPages)} صفحة
                      </span>
                      <button
                        type="button"
                        className={`icon-btn bordered ${isSaved ? 'text-[var(--primary)]' : ''}`}
                        onClick={() => handleToggleBookmark(doc)}
                        aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ في المحفوظات'}
                        title={isSaved ? 'إزالة من المحفوظات' : 'حفظ في المحفوظات'}
                      >
                        <Bookmark
                          size={15}
                          fill={isSaved ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                    <h2 className="archive-doc-title">{doc.title}</h2>
                    <p className="archive-doc-en" dir="ltr">
                      {doc.titleEn}
                    </p>
                    <p className="archive-doc-stats tabular-nums">
                      {formatNumber(doc.wordCount)} كلمة ·{' '}
                      {formatNumber(doc.headingsCount)} عنوان فرعي
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mt-auto pt-3">
                      <Link
                        to={`/livestock/archive/${doc.id}`}
                        className="btn-primary whitespace-nowrap shrink-0"
                      >
                        <BookOpen size={15} />
                        <span>قراءة التفريغ</span>
                      </Link>
                      <button
                        type="button"
                        className="btn-outline whitespace-nowrap shrink-0"
                        onClick={() => setPreviewDoc(doc)}
                      >
                        <ExternalLink size={15} />
                        <span>معاينة</span>
                      </button>
                      <a
                        href={doc.pdfUrl}
                        download={meta?.downloadName || `${doc.id}.pdf`}
                        className="btn-outline whitespace-nowrap shrink-0"
                      >
                        <Download size={15} />
                        <span>تنزيل</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <section className="archive-search-section">
          {indexLoading ? (
            <div className="center-state py-10">
              <div className="spinner" />
              <p>جاري تحميل فهرس البحث…</p>
            </div>
          ) : !query.trim() ? (
            <div className="library-empty">
              <Search size={32} />
              <p>اكتب كلمة أو عبارة للبحث داخل جميع صفحات مراجع الإنتاج الحيواني ({formatNumber(manifest.stats.pages)} صفحة).</p>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="library-empty">
              <FileSearch size={32} />
              <p>لم يتم العثور على نتائج مطابقة لـ «{query}».</p>
            </div>
          ) : (
            <>
              <div className="library-results-bar">
                <span>
                  نتائج البحث عن «{query}»: {formatNumber(searchResults.length)}{' '}
                  صفحة{searchResults.length === 120 ? ' (أول 120 نتيجة)' : ''}
                </span>
              </div>
              <div className="archive-results-list">
                {searchResults.map((entry, idx) => {
                  const cat = catInfo(entry.category);
                  const snippet = buildSnippet(
                    entry.snippet,
                    entry.normText,
                    query
                  );
                  return (
                    <Link
                      key={`${entry.docId}-${entry.page}-${idx}`}
                      to={`/livestock/archive/${entry.docId}?page=${entry.page}&q=${encodeURIComponent(query)}`}
                      className="archive-result-card"
                    >
                      <div className="archive-result-main">
                        <div className="archive-result-meta">
                          <span className="archive-result-doc">
                            {entry.docTitle}
                          </span>
                          <span className="tabular-nums">
                            {cat.label} · صفحة {formatNumber(entry.page)}
                          </span>
                        </div>
                        <h3 className="archive-result-title">
                          {renderHighlighted(entry.title, query)}
                        </h3>
                        <p className="archive-result-snippet">
                          {renderHighlighted(snippet, query)}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {previewDoc && (
        <div
          className="pdf-modal-backdrop"
          onClick={() => setPreviewDoc(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة ${previewDoc.title}`}
        >
          <div
            className="pdf-modal-shell"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pdf-modal-header">
              <div className="pdf-modal-title-wrap">
                <h3>{previewDoc.title}</h3>
                <p className="tabular-nums">
                  {formatNumber(previewDoc.numPages)} صفحة ·{' '}
                  {catInfo(previewDoc.category).label}
                </p>
              </div>
              <div className="pdf-modal-actions">
                <a
                  href={previewDoc.pdfUrl}
                  download={
                    pdfMetaByUrl.get(previewDoc.pdfUrl)?.downloadName ||
                    `${previewDoc.id}.pdf`
                  }
                  className="pdf-modal-btn whitespace-nowrap shrink-0"
                >
                  <Download size={15} />
                  <span>تنزيل PDF</span>
                </a>
                <button
                  type="button"
                  className="icon-btn bordered"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="إغلاق المعاينة"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="pdf-modal-note">
              يمكنك قراءة النص المفرّغ والبحث فيه داخل صفحة المرجع، أو تصفح ملف PDF الأصلي هنا.
            </div>
            <div className="pdf-modal-frame-wrap">
              <iframe
                src={previewDoc.pdfUrl}
                title={previewDoc.title}
                className="pdf-modal-frame"
              />
              <div className="pdf-modal-fallback">
                <span>إذا لم يظهر الملف داخل المتصفح:</span>
                <a
                  href={previewDoc.pdfUrl}
                  download={
                    pdfMetaByUrl.get(previewDoc.pdfUrl)?.downloadName ||
                    `${previewDoc.id}.pdf`
                  }
                  className="btn-outline"
                >
                  <Download size={15} />
                  <span>تنزيل الملف</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
