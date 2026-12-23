import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpenText,
  FileSearch,
  FileText,
  Image as ImageIcon,
  Layers,
  Search,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PDF_CATEGORIES, PDF_CATEGORY_MAP, type PdfCategoryKey } from '../data/pdfLibrary';
import type {
  ArchiveGalleryItem,
  ArchiveManifest,
  ArchiveSearchEntry,
} from '../types/archive';
import {
  loadArchiveGallery,
  loadArchiveManifest,
  loadArchiveSearchIndex,
} from '../utils/archiveLoader';
import { formatNumber, highlightTextParts, normalizeArabic } from '../utils/arabic';

type ArchiveTab = 'docs' | 'search' | 'gallery';

const QUICK_TERMS = [
  'نيوكاسل',
  'Var2',
  'Deventer',
  'Silymarin',
  'السالمونيلا',
  'E. coli',
  'Tiamulin',
  'PCR',
  'IBH',
  'التشريح',
  'التطهير',
  'Virkon-S',
  'الفورمالين',
];

function HighlightedText({ text, query }: { text: string; query: string }) {
  const parts = highlightTextParts(text, query);
  return (
    <>
      {parts.map((part, idx) =>
        part.hit ? (
          <mark key={idx} className="search-mark">
            {part.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part.text}</React.Fragment>
        )
      )}
    </>
  );
}

export const ArchivePage: React.FC = () => {
  const { openLightbox } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as ArchiveTab) || 'docs';
  const initialQ = searchParams.get('q') || '';

  const [tab, setTab] = useState<ArchiveTab>(initialQ ? 'search' : initialTab);
  const [query, setQuery] = useState(initialQ);
  const [categoryFilter, setCategoryFilter] = useState<'all' | PdfCategoryKey>('all');
  const [docFilter, setDocFilter] = useState<string>('all');
  const [visibleGalleryCount, setVisibleGalleryCount] = useState(24);

  const [manifest, setManifest] = useState<ArchiveManifest | null>(null);
  const [searchIndex, setSearchIndex] = useState<ArchiveSearchEntry[] | null>(null);
  const [gallery, setGallery] = useState<ArchiveGalleryItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadArchiveManifest(), loadArchiveSearchIndex(), loadArchiveGallery()])
      .then(([m, s, g]) => {
        if (!active) return;
        setManifest(m);
        setSearchIndex(s);
        setGallery(g);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذّر تحميل بيانات الأرشيف');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reset gallery pagination when filters change
  useEffect(() => {
    setVisibleGalleryCount(24);
  }, [categoryFilter, docFilter, query, tab]);

  const normQuery = useMemo(() => normalizeArabic(query), [query]);
  const queryTokens = useMemo(
    () => normQuery.split(' ').filter((tok) => tok.length >= 2),
    [normQuery]
  );

  const filteredDocs = useMemo(() => {
    if (!manifest) return [];
    return manifest.documents.filter((doc) => {
      if (categoryFilter !== 'all' && !doc.categories.includes(categoryFilter)) return false;
      if (!normQuery) return true;
      return normalizeArabic(`${doc.title} ${doc.titleEn}`).includes(normQuery);
    });
  }, [manifest, categoryFilter, normQuery]);

  const searchResults = useMemo(() => {
    if (!searchIndex || queryTokens.length === 0) return [];
    const matches: Array<{ entry: ArchiveSearchEntry; score: number }> = [];
    for (const entry of searchIndex) {
      if (categoryFilter !== 'all' && !entry.categories.includes(categoryFilter)) continue;
      if (docFilter !== 'all' && entry.docId !== docFilter) continue;
      const allFound = queryTokens.every((tok) => entry.normText.includes(tok));
      if (!allFound) continue;
      const normTitle = normalizeArabic(entry.title);
      let score = 1;
      for (const tok of queryTokens) {
        if (normTitle.includes(tok)) score += 6;
        // Count occurrences (capped)
        let idx = entry.normText.indexOf(tok);
        let c = 0;
        while (idx !== -1 && c < 8) {
          c++;
          idx = entry.normText.indexOf(tok, idx + tok.length);
        }
        score += c;
      }
      if (entry.imageUrl) score += 0.5;
      matches.push({ entry, score });
    }
    matches.sort((a, b) => b.score - a.score);
    return matches.map((m) => m.entry);
  }, [searchIndex, queryTokens, categoryFilter, docFilter]);

  const filteredGallery = useMemo(() => {
    if (!gallery) return [];
    return gallery.filter((item) => {
      if (categoryFilter !== 'all' && !item.categories.includes(categoryFilter)) return false;
      if (docFilter !== 'all' && item.docId !== docFilter) return false;
      if (queryTokens.length > 0 && !queryTokens.every((tok) => item.normText.includes(tok))) {
        return false;
      }
      return true;
    });
  }, [gallery, categoryFilter, docFilter, queryTokens]);

  const handleSearchChange = (val: string) => {
    setQuery(val);
    if (val.trim().length >= 2 && tab === 'docs') {
      setTab('search');
      setSearchParams({ tab: 'search', q: val }, { replace: true });
    } else if (!val.trim() && tab === 'search') {
      setSearchParams({ tab: 'search' }, { replace: true });
    }
  };

  const handleTabChange = (nextTab: ArchiveTab) => {
    setTab(nextTab);
    const params: Record<string, string> = { tab: nextTab };
    if (query.trim()) params.q = query.trim();
    setSearchParams(params, { replace: true });
  };

  const handleQuickTerm = (term: string) => {
    setQuery(term);
    setTab('search');
    setSearchParams({ tab: 'search', q: term }, { replace: true });
  };

  const openGalleryImage = (index: number) => {
    const visible = filteredGallery.slice(0, visibleGalleryCount);
    openLightbox(
      visible.map((g) => ({
        id: g.id,
        src: g.imageUrl,
        width: 1000,
        height: 1400,
        caption: `${g.title} — صفحة ${formatNumber(g.page)} (${g.docTitle})`,
        sectionHeading: g.docTitle,
      })),
      index
    );
  };

  if (loading) {
    return (
      <div className="center-state" style={{ minHeight: '60vh' }}>
        <div className="spinner" />
        <span>جارٍ تحميل الأرشيف المفرّغ وفهرس البحث...</span>
      </div>
    );
  }

  if (error || !manifest) {
    return (
      <div className="center-state" style={{ minHeight: '50vh' }}>
        <strong>{error ?? 'تعذّر تحميل الأرشيف'}</strong>
      </div>
    );
  }

  return (
    <div className="page-container">
      <section className="hero-card library-hero">
        <div className="hero-kicker">
          <Sparkles size={15} />
          <span>تفريغ كامل ومنظّم • نصوص + صور + فهرس بحث فوري</span>
        </div>

        <h1 className="hero-title">{manifest.title}</h1>
        <p className="hero-subtitle">{manifest.subtitle}</p>

        <div className="library-search-wrap">
          <Search size={18} className="library-search-icon" />
          <input
            type="search"
            className="library-search-input"
            placeholder={`ابحث داخل ${formatNumber(manifest.stats.words)} كلمة و${formatNumber(manifest.stats.imagePages)} صفحة مصوّرة (مثال: Deventer، Virkon-S، الفورمالين، Var2)...`}
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            aria-label="البحث الشامل في الأرشيف المفرّغ"
          />
          {query && (
            <button
              type="button"
              className="library-search-clear"
              onClick={() => handleSearchChange('')}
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
              className="archive-quick-chip"
              onClick={() => handleQuickTerm(term)}
            >
              {term}
            </button>
          ))}
        </div>

        <div className="hero-stats-grid library-stats-grid">
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.documents)}</div>
            <div className="hero-stat-label">وثائق مفرّغة بالكامل</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.pages)}</div>
            <div className="hero-stat-label">صفحة نصية ومفهرسة</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.imagePages)}</div>
            <div className="hero-stat-label">صفحة مصوّرة وأطلس</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.words)}</div>
            <div className="hero-stat-label">كلمة قابلة للبحث</div>
          </div>
        </div>
      </section>

      <div className="archive-tabs-bar" role="tablist" aria-label="عرض الأرشيف">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'docs'}
          className={`archive-tab-btn ${tab === 'docs' ? 'active' : ''}`}
          onClick={() => handleTabChange('docs')}
        >
          <BookOpenText size={17} />
          <span>الوثائق المفرّغة ({formatNumber(manifest.documents.length)})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'search'}
          className={`archive-tab-btn ${tab === 'search' ? 'active' : ''}`}
          onClick={() => handleTabChange('search')}
        >
          <FileSearch size={17} />
          <span>
            البحث في النصوص
            {queryTokens.length > 0 ? ` (${formatNumber(searchResults.length)})` : ''}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'gallery'}
          className={`archive-tab-btn ${tab === 'gallery' ? 'active' : ''}`}
          onClick={() => handleTabChange('gallery')}
        >
          <ImageIcon size={17} />
          <span>معرض الصور والأطالس ({formatNumber(filteredGallery.length)})</span>
        </button>
      </div>

      <div className="archive-filters-row">
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`filter-chip ${categoryFilter === 'all' ? 'active' : ''}`}
            onClick={() => setCategoryFilter('all')}
          >
            الكل
          </button>
          {PDF_CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              className={`filter-chip ${categoryFilter === cat.key ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat.key)}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>

        {(tab === 'search' || tab === 'gallery') && (
          <select
            className="archive-doc-select"
            value={docFilter}
            onChange={(e) => setDocFilter(e.target.value)}
            aria-label="تصفية حسب المرجع"
          >
            <option value="all">جميع المراجع ({formatNumber(manifest.documents.length)})</option>
            {manifest.documents.map((d) => (
              <option key={d.id} value={d.id}>
                {formatNumber(d.order)}. {d.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* TAB 1: Documents Grid */}
      {tab === 'docs' && (
        <div className="archive-docs-grid">
          {filteredDocs.map((doc) => {
            const cat = PDF_CATEGORY_MAP[doc.category];
            return (
              <Link
                key={doc.id}
                to={`/archive/${doc.id}`}
                className="archive-doc-card"
                style={{ '--doc-accent': cat.color } as React.CSSProperties}
              >
                <div className="archive-doc-cover">
                  {doc.coverImage ? (
                    <img src={doc.coverImage} alt={doc.title} loading="lazy" />
                  ) : (
                    <div className="archive-doc-cover-placeholder">
                      <FileText size={40} />
                    </div>
                  )}
                  <span className="chapter-num-pill">مرجع {formatNumber(doc.order)}</span>
                  {doc.hasCuratedTranscription && (
                    <span className="archive-curated-pill">تفريغ محرّر بعناية</span>
                  )}
                </div>

                <div className="archive-doc-body">
                  <div className="library-badges" style={{ marginBottom: 4 }}>
                    {doc.categories.map((ck) => (
                      <span key={ck} className={`cat-badge ${PDF_CATEGORY_MAP[ck].badgeClass}`}>
                        {PDF_CATEGORY_MAP[ck].shortLabel}
                      </span>
                    ))}
                  </div>
                  <h2 className="archive-doc-title">{doc.title}</h2>
                  <p className="archive-doc-en" dir="ltr">
                    {doc.titleEn}
                  </p>

                  <div className="archive-doc-stats">
                    <span>
                      <FileText size={13} />
                      {formatNumber(doc.numPages)} صفحة
                    </span>
                    <span>
                      <ImageIcon size={13} />
                      {formatNumber(doc.imagePages)} مصوّرة
                    </span>
                    <span>
                      <BookOpenText size={13} />
                      {formatNumber(doc.wordCount)} كلمة
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* TAB 2: Full-Text Search Results */}
      {tab === 'search' && (
        <section className="archive-search-section">
          {queryTokens.length === 0 ? (
            <div className="center-state library-empty">
              <FileSearch size={38} opacity={0.4} />
              <strong>اكتب كلمة للبحث داخل جميع الصفحات المفرّغة</strong>
              <span>يمكنك البحث بالعربية أو بالإنجليزية عن أي مرض، لقاح، جرعة، أو آفة تشريحية.</span>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="center-state library-empty">
              <Layers size={36} opacity={0.4} />
              <strong>لا توجد نتائج مطابقة لـ «{query}»</strong>
              <span>جرّب كلمة أقصر أو غيّر التصنيف إلى «الكل».</span>
            </div>
          ) : (
            <>
              <div className="library-results-bar">
                تم العثور على {formatNumber(searchResults.length)} صفحة مطابقة لـ «{query}»
              </div>
              <div className="archive-results-list">
                {searchResults.slice(0, 80).map((res) => (
                  <Link
                    key={`${res.docId}-${res.page}`}
                    to={`/archive/${res.docId}?page=${res.page}&q=${encodeURIComponent(query.trim())}`}
                    className="archive-result-card"
                  >
                    <div className="archive-result-main">
                      <div className="archive-result-meta">
                        <span className={`cat-badge ${PDF_CATEGORY_MAP[res.category].badgeClass}`}>
                          {PDF_CATEGORY_MAP[res.category].shortLabel}
                        </span>
                        <span className="archive-result-doc">{res.docTitle}</span>
                        <span className="library-pages-pill">صفحة {formatNumber(res.page)}</span>
                      </div>
                      <h3 className="archive-result-title">
                        <HighlightedText text={res.title} query={query} />
                      </h3>
                      <p className="archive-result-snippet">
                        <HighlightedText text={res.snippet} query={query} />
                      </p>
                    </div>

                    {res.imageUrl && (
                      <div className="archive-result-thumb">
                        <img src={res.imageUrl} alt={res.title} loading="lazy" />
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 3: Illustrated Pages Gallery */}
      {tab === 'gallery' && (
        <section>
          {filteredGallery.length === 0 ? (
            <div className="center-state library-empty">
              <ImageIcon size={36} opacity={0.4} />
              <strong>لا توجد لوحات مصوّرة مطابقة للتصفية الحالية</strong>
            </div>
          ) : (
            <>
              <div className="library-results-bar">
                عرض {formatNumber(Math.min(visibleGalleryCount, filteredGallery.length))} من أصل{' '}
                {formatNumber(filteredGallery.length)} لوحة وصفحة مصوّرة
              </div>
              <div className="archive-gallery-grid">
                {filteredGallery.slice(0, visibleGalleryCount).map((item, idx) => (
                  <article key={item.id} className="archive-gallery-card">
                    <button
                      type="button"
                      className="archive-gallery-img-btn"
                      onClick={() => openGalleryImage(idx)}
                      aria-label={`تكبير صورة ${item.title}`}
                    >
                      <img src={item.imageUrl} alt={item.title} loading="lazy" />
                      <span className="archive-zoom-badge">
                        <ZoomIn size={14} />
                      </span>
                      <span className="archive-gallery-page-pill">
                        ص {formatNumber(item.page)}
                      </span>
                    </button>
                    <div className="archive-gallery-body">
                      <span className={`cat-badge ${PDF_CATEGORY_MAP[item.category].badgeClass}`}>
                        {PDF_CATEGORY_MAP[item.category].shortLabel}
                      </span>
                      <h3 className="archive-gallery-title">
                        <HighlightedText text={item.title} query={query} />
                      </h3>
                      <p className="archive-gallery-doc">{item.docTitle}</p>
                      <Link
                        to={`/archive/${item.docId}?page=${item.page}${query.trim() ? `&q=${encodeURIComponent(query.trim())}` : ''}`}
                        className="archive-gallery-open"
                      >
                        فتح النص المفرّغ للصفحة
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {filteredGallery.length > visibleGalleryCount && (
                <div style={{ textAlign: 'center', marginTop: 22 }}>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setVisibleGalleryCount((c) => c + 24)}
                  >
                    عرض المزيد من الصور ({formatNumber(filteredGallery.length - visibleGalleryCount)} متبقية)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
};
