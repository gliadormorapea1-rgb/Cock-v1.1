import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Search,
  X,
  Copy,
  Check,
  Bookmark,
  ExternalLink,
  Download,
  BookOpen,
} from 'lucide-react';
import type {
  LivestockArchiveDocument,
  LivestockArchiveManifest,
  LivestockArchivePageEntry,
} from '../types/livestockArchive';
import {
  loadLivestockArchiveDocument,
  loadLivestockArchiveManifest,
} from '../utils/livestockArchiveLoader';
import {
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

function pageToPlainText(p: LivestockArchivePageEntry): string {
  const lines: string[] = [];
  if (p.title) lines.push(p.title);
  for (const b of p.blocks) {
    if (b.type === 'list' && b.items) {
      for (const it of b.items) lines.push(`- ${it}`);
    } else if (b.text) {
      lines.push(b.text);
    }
  }
  return lines.join('\n');
}

export default function LivestockArchiveDocPage() {
  const { docId } = useParams<{ docId: string }>();
  const [searchParams] = useSearchParams();
  const targetPageParam = Number(searchParams.get('page') || 0);
  const initialQ = searchParams.get('q') || '';

  const [doc, setDoc] = useState<LivestockArchiveDocument | null>(null);
  const [manifest, setManifest] = useState<LivestockArchiveManifest | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterQ, setFilterQ] = useState(initialQ);
  const [copiedPage, setCopiedPage] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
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
    setFilterQ(initialQ);
  }, [docId, initialQ]);

  useEffect(() => {
    if (!docId) return;
    let alive = true;
    setLoading(true);
    setError(null);
    Promise.all([
      loadLivestockArchiveDocument(docId),
      loadLivestockArchiveManifest().catch(() => null),
    ])
      .then(([docData, manifestData]) => {
        if (!alive) return;
        setDoc(docData);
        setManifest(manifestData);
      })
      .catch(() => {
        if (!alive) return;
        setError('تعذّر تحميل هذا المرجع من أرشيف الإنتاج الحيواني.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [docId]);

  useEffect(() => {
    if (!doc || !targetPageParam || targetPageParam < 1) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(`ls-page-${targetPageParam}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
    return () => window.clearTimeout(t);
  }, [doc, targetPageParam]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewOpen]);

  const visiblePages = useMemo(() => {
    if (!doc) return [];
    const qNorm = normalizeArabic(filterQ).trim();
    if (!qNorm) return doc.pages;
    const terms = qNorm.split(/\s+/).filter(Boolean);
    return doc.pages.filter((p) => {
      const hay = normalizeArabic(pageToPlainText(p));
      return terms.every((t) => hay.includes(t));
    });
  }, [doc, filterQ]);

  const { prevDoc, nextDoc } = useMemo(() => {
    if (!manifest || !doc) return { prevDoc: null, nextDoc: null };
    const idx = manifest.documents.findIndex((d) => d.id === doc.id);
    return {
      prevDoc: idx > 0 ? manifest.documents[idx - 1] : null,
      nextDoc:
        idx >= 0 && idx < manifest.documents.length - 1
          ? manifest.documents[idx + 1]
          : null,
    };
  }, [manifest, doc]);

  const downloadName = useMemo(() => {
    if (!doc) return 'document.pdf';
    return (
      LIVESTOCK_PDF_LIBRARY.find((p) => p.fileUrl === doc.pdfUrl)
        ?.downloadName || `${doc.id}.pdf`
    );
  }, [doc]);

  const handleCopyPage = async (p: LivestockArchivePageEntry) => {
    try {
      await navigator.clipboard.writeText(pageToPlainText(p));
      setCopiedPage(p.page);
      window.setTimeout(() => setCopiedPage(null), 1600);
    } catch {
      // clipboard blocked in sandbox
    }
  };

  const handleToggleDocBookmark = () => {
    if (!doc) return;
    toggleLivestockBookmark({
      id: `doc:${doc.id}`,
      docId: doc.id,
      title: doc.title,
      subtitle: `${formatNumber(doc.numPages)} صفحة · ${formatNumber(doc.wordCount)} كلمة`,
      url: `/livestock/archive/${doc.id}`,
    });
  };

  const handleTogglePageBookmark = (p: LivestockArchivePageEntry) => {
    if (!doc) return;
    toggleLivestockBookmark({
      id: `doc:${doc.id}:p:${p.page}`,
      docId: doc.id,
      page: p.page,
      title: `${doc.title} — صفحة ${formatNumber(p.page)}`,
      subtitle: p.title || undefined,
      url: `/livestock/archive/${doc.id}?page=${p.page}`,
    });
  };

  if (loading) {
    return (
      <div className="page-container center-state">
        <div className="spinner" />
        <p>جاري تحميل نص المرجع…</p>
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="page-container center-state">
        <BookOpen size={32} />
        <p>{error || 'المرجع غير موجود.'}</p>
        <Link to="/livestock/archive" className="btn-outline">
          العودة إلى أرشيف الإنتاج الحيواني
        </Link>
      </div>
    );
  }

  const catLabel =
    LIVESTOCK_PDF_CATEGORY_MAP[doc.category as LivestockPdfCategoryKey]
      ?.label || doc.category;
  const isDocSaved = bookmarkedIds.has(`doc:${doc.id}`);

  return (
    <div className="page-container">
      <div className="archive-doc-topbar">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/livestock/archive"
            className="archive-back-btn whitespace-nowrap shrink-0"
          >
            <ArrowRight size={16} />
            <span>الأرشيف المفرّغ</span>
          </Link>
          <Link
            to="/livestock?tab=library"
            className="btn-outline whitespace-nowrap shrink-0"
          >
            <span>مكتبة PDF الحيواني</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-outline whitespace-nowrap shrink-0"
            onClick={handleToggleDocBookmark}
          >
            <Bookmark
              size={15}
              fill={isDocSaved ? 'currentColor' : 'none'}
            />
            <span>{isDocSaved ? 'محفوظ' : 'حفظ المرجع'}</span>
          </button>
          <button
            type="button"
            className="btn-outline whitespace-nowrap shrink-0"
            onClick={() => setPreviewOpen(true)}
          >
            <ExternalLink size={15} />
            <span>معاينة PDF</span>
          </button>
          <a
            href={doc.pdfUrl}
            download={downloadName}
            className="btn-primary whitespace-nowrap shrink-0"
          >
            <Download size={15} />
            <span>تنزيل PDF</span>
          </a>
        </div>
      </div>

      <section className="chapter-hero archive-reader-hero">
        <div className="hero-kicker">
          <span>
            {catLabel} · مرجع #{formatNumber(doc.order)}
          </span>
        </div>
        <h1 className="archive-reader-title">{doc.title}</h1>
        <p className="archive-reader-en" dir="ltr">
          {doc.titleEn}
        </p>
        <p className="archive-reader-stats tabular-nums">
          {formatNumber(doc.numPages)} صفحة · {formatNumber(doc.wordCount)} كلمة
          · {formatNumber(doc.headingsCount)} عنوان فرعي
        </p>
        {doc.transcriptionNote && (
          <p className="archive-curated-note">{doc.transcriptionNote}</p>
        )}
      </section>

      <div className="archive-doc-controls">
        <div className="library-search-wrap archive-inline-search">
          <Search size={17} className="library-search-icon" />
          <input
            type="search"
            value={filterQ}
            onChange={(e) => setFilterQ(e.target.value)}
            placeholder="ابحث داخل صفحات هذا المرجع فقط…"
            className="library-search-input"
            aria-label="البحث داخل المرجع"
          />
          {filterQ && (
            <button
              type="button"
              className="library-search-clear"
              onClick={() => setFilterQ('')}
              aria-label="مسح البحث"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <span className="archive-visible-count tabular-nums">
          عرض {formatNumber(visiblePages.length)} من{' '}
          {formatNumber(doc.pages.length)} صفحة
        </span>
      </div>

      <div className="archive-reader-layout">
        <aside className="archive-reader-toc" aria-label="فهرس الصفحات">
          <div className="archive-toc-header">
            <span>فهرس الصفحات</span>
          </div>
          <nav className="archive-toc-list">
            {visiblePages.map((p) => (
              <a
                key={p.page}
                href={`#ls-page-${p.page}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(`ls-page-${p.page}`);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="archive-toc-item"
              >
                <span className="archive-toc-pnum tabular-nums">
                  {formatNumber(p.page)}
                </span>
                <span className="archive-toc-label">
                  {p.title || `صفحة ${formatNumber(p.page)}`}
                </span>
              </a>
            ))}
          </nav>
        </aside>

        <div className="archive-pages-stream">
          {visiblePages.length === 0 ? (
            <div className="library-empty">
              <Search size={28} />
              <p>لا توجد صفحات مطابقة لعبارة «{filterQ}» في هذا المرجع.</p>
            </div>
          ) : (
            visiblePages.map((p) => {
              const pageSaved = bookmarkedIds.has(
                `doc:${doc.id}:p:${p.page}`
              );
              return (
                <article
                  key={p.page}
                  id={`ls-page-${p.page}`}
                  className="archive-page-card"
                >
                  <header className="archive-page-header">
                    <div className="archive-page-title-wrap">
                      <span
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: 'var(--primary)' }}
                      >
                        صفحة {formatNumber(p.page)}
                      </span>
                      {p.title && (
                        <h2 className="archive-page-title">
                          {renderHighlighted(p.title, filterQ)}
                        </h2>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className="icon-btn bordered"
                        onClick={() => handleCopyPage(p)}
                        title="نسخ نص الصفحة"
                        aria-label={`نسخ نص صفحة ${p.page}`}
                      >
                        {copiedPage === p.page ? (
                          <Check size={15} />
                        ) : (
                          <Copy size={15} />
                        )}
                      </button>
                      <button
                        type="button"
                        className={`icon-btn bordered ${pageSaved ? 'text-[var(--primary)]' : ''}`}
                        onClick={() => handleTogglePageBookmark(p)}
                        title={pageSaved ? 'إزالة حفظ الصفحة' : 'حفظ الصفحة'}
                        aria-label={pageSaved ? 'إزالة حفظ الصفحة' : 'حفظ الصفحة'}
                      >
                        <Bookmark
                          size={15}
                          fill={pageSaved ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                  </header>

                  <div className="archive-page-content">
                    <div className="archive-page-text">
                      {p.blocks.length === 0 ? (
                        <p
                          className="archive-block-para"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          صفحة لا تحتوي على نص مستخرج — يمكنك معاينة ملف PDF الأصلي للاطلاع على محتواها المرئي.
                        </p>
                      ) : (
                        p.blocks.map((b, bi) => {
                          if (b.type === 'heading' && b.text) {
                            return (
                              <h3 key={bi} className="archive-block-heading">
                                {renderHighlighted(b.text, filterQ)}
                              </h3>
                            );
                          }
                          if (b.type === 'list' && b.items && b.items.length > 0) {
                            return (
                              <ul key={bi} className="archive-block-list">
                                {b.items.map((it, ii) => (
                                  <li key={ii}>
                                    {renderHighlighted(it, filterQ)}
                                  </li>
                                ))}
                              </ul>
                            );
                          }
                          if (b.text) {
                            return (
                              <p key={bi} className="archive-block-para">
                                {renderHighlighted(b.text, filterQ)}
                              </p>
                            );
                          }
                          return null;
                        })
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}

          {(prevDoc || nextDoc) && (
            <nav className="prev-next-grid" aria-label="التنقل بين المراجع">
              {prevDoc ? (
                <Link
                  to={`/livestock/archive/${prevDoc.id}`}
                  className="prev-next-card"
                >
                  <span className="prev-next-label">
                    <ArrowRight size={14} /> المرجع السابق
                  </span>
                  <strong>{prevDoc.title}</strong>
                </Link>
              ) : (
                <div />
              )}
              {nextDoc ? (
                <Link
                  to={`/livestock/archive/${nextDoc.id}`}
                  className="prev-next-card"
                  style={{ textAlign: 'end' }}
                >
                  <span className="prev-next-label" style={{ justifyContent: 'flex-end' }}>
                    المرجع التالي <ArrowLeft size={14} />
                  </span>
                  <strong>{nextDoc.title}</strong>
                </Link>
              ) : (
                <div />
              )}
            </nav>
          )}
        </div>
      </div>

      {previewOpen && (
        <div
          className="pdf-modal-backdrop"
          onClick={() => setPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة ${doc.title}`}
        >
          <div
            className="pdf-modal-shell"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pdf-modal-header">
              <div className="pdf-modal-title-wrap">
                <h3>{doc.title}</h3>
                <p className="tabular-nums">
                  {formatNumber(doc.numPages)} صفحة · {catLabel}
                </p>
              </div>
              <div className="pdf-modal-actions">
                <a
                  href={doc.pdfUrl}
                  download={downloadName}
                  className="pdf-modal-btn whitespace-nowrap shrink-0"
                >
                  <Download size={15} />
                  <span>تنزيل PDF</span>
                </a>
                <button
                  type="button"
                  className="icon-btn bordered"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="إغلاق المعاينة"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="pdf-modal-note">
              يمكنك العودة في أي وقت إلى النص المفرّغ للبحث ونسخ الفقرات.
            </div>
            <div className="pdf-modal-frame-wrap">
              <iframe
                src={doc.pdfUrl}
                title={doc.title}
                className="pdf-modal-frame"
              />
              <div className="pdf-modal-fallback">
                <span>إذا لم يظهر الملف داخل المتصفح:</span>
                <a
                  href={doc.pdfUrl}
                  download={downloadName}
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
