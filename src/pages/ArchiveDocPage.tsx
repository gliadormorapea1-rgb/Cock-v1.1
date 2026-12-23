import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  List,
  Search,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PDF_CATEGORY_MAP } from '../data/pdfLibrary';
import type { ArchiveDocument, ArchiveManifest, ArchivePageEntry } from '../types/archive';
import { loadArchiveDocument, loadArchiveManifest } from '../utils/archiveLoader';
import { formatNumber, highlightTextParts, normalizeArabic } from '../utils/arabic';

function Highlight({ text, query }: { text: string; query: string }) {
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

export const ArchiveDocPage: React.FC = () => {
  const { docId = '' } = useParams<{ docId: string }>();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const targetPageParam = Number(searchParams.get('page') || 0);

  const { openLightbox, showToast } = useApp();

  const [doc, setDoc] = useState<ArchiveDocument | null>(null);
  const [manifest, setManifest] = useState<ArchiveManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [docQuery, setDocQuery] = useState(initialQuery);
  const [imagesOnly, setImagesOnly] = useState(false);

  useEffect(() => {
    setDocQuery(initialQuery);
  }, [docId, initialQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([loadArchiveDocument(docId), loadArchiveManifest()])
      .then(([d, m]) => {
        if (!active) return;
        setDoc(d);
        setManifest(m);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذّر تحميل الوثيقة');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [docId]);

  // Smooth-scroll to target page once loaded
  useEffect(() => {
    if (!doc || !targetPageParam) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(`archive-page-${targetPageParam}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(t);
  }, [doc, targetPageParam]);

  const normQuery = useMemo(() => normalizeArabic(docQuery), [docQuery]);
  const tokens = useMemo(() => normQuery.split(' ').filter((t) => t.length >= 2), [normQuery]);

  const visiblePages = useMemo(() => {
    if (!doc) return [];
    return doc.pages.filter((p) => {
      if (imagesOnly && !p.hasImage) return false;
      if (tokens.length === 0) return true;
      const text = [
        p.title,
        ...p.blocks.map((b) => (b.type === 'list' ? b.items.join(' ') : b.text)),
      ].join(' ');
      const norm = normalizeArabic(text);
      return tokens.every((tok) => norm.includes(tok));
    });
  }, [doc, imagesOnly, tokens]);

  const { prevDoc, nextDoc } = useMemo(() => {
    if (!manifest || !doc) return { prevDoc: null, nextDoc: null };
    const idx = manifest.documents.findIndex((d) => d.id === doc.id);
    return {
      prevDoc: idx > 0 ? manifest.documents[idx - 1] : null,
      nextDoc: idx >= 0 && idx < manifest.documents.length - 1 ? manifest.documents[idx + 1] : null,
    };
  }, [manifest, doc]);

  const copyPageText = async (p: ArchivePageEntry) => {
    const lines = p.blocks.map((b) =>
      b.type === 'list' ? b.items.map((it) => `• ${it}`).join('\n') : b.text
    );
    const full = `${doc?.title ?? ''} — صفحة ${p.page}\n\n${lines.join('\n\n')}`.trim();
    try {
      await navigator.clipboard.writeText(full);
      showToast(`تم نسخ نص صفحة ${formatNumber(p.page)}`);
    } catch {
      showToast('تعذّر النسخ التلقائي');
    }
  };

  const openPageImage = (p: ArchivePageEntry) => {
    if (!doc || !p.imageUrl) return;
    const allImgPages = doc.pages.filter((x) => x.hasImage && x.imageUrl);
    const idx = allImgPages.findIndex((x) => x.page === p.page);
    openLightbox(
      allImgPages.map((x) => ({
        id: `${doc.id}-p${x.page}`,
        src: x.imageUrl!,
        width: 1000,
        height: 1400,
        caption: `${x.title} — صفحة ${formatNumber(x.page)}`,
        sectionHeading: doc.title,
      })),
      Math.max(0, idx)
    );
  };

  if (loading) {
    return (
      <div className="center-state" style={{ minHeight: '60vh' }}>
        <div className="spinner" />
        <span>جارٍ تحميل التفريغ الكامل...</span>
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="center-state" style={{ minHeight: '50vh', gap: 14 }}>
        <strong>{error ?? 'الوثيقة غير موجودة'}</strong>
        <Link to="/archive" className="btn-outline">
          العودة إلى الأرشيف المفرّغ
        </Link>
      </div>
    );
  }

  const jumpToPage = (pnum: number) => {
    const el = document.getElementById(`archive-page-${pnum}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="page-container">
      <div className="archive-doc-topbar">
        <Link to="/archive" className="btn-outline archive-back-btn">
          <ArrowRight size={16} />
          <span>العودة للأرشيف المفرّغ</span>
        </Link>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/library" className="btn-outline">
            <FileText size={16} />
            <span>مكتبة الـ PDF</span>
          </Link>
          <a href={doc.pdfUrl} download className="btn-primary">
            <Download size={16} />
            <span>تحميل PDF الأصلي</span>
          </a>
        </div>
      </div>

      <section className="chapter-hero archive-reader-hero">
        <div className="library-badges" style={{ marginBottom: 10 }}>
          {doc.categories.map((ck) => (
            <span key={ck} className={`cat-badge ${PDF_CATEGORY_MAP[ck].badgeClass}`}>
              {PDF_CATEGORY_MAP[ck].shortLabel}
            </span>
          ))}
          <span className="library-pages-pill">مرجع {formatNumber(doc.order)}</span>
        </div>
        <h1 className="archive-reader-title">{doc.title}</h1>
        <p className="archive-reader-en" dir="ltr">
          {doc.titleEn}
        </p>

        <div className="archive-reader-stats">
          <span>{formatNumber(doc.numPages)} صفحة مفرّغة</span>
          <span>•</span>
          <span>{formatNumber(doc.imagePages)} صفحة مصوّرة</span>
          <span>•</span>
          <span>{formatNumber(doc.wordCount)} كلمة قابلة للبحث</span>
        </div>

        {doc.transcriptionNote && (
          <div className="archive-curated-note">
            <Sparkles size={15} />
            <span>{doc.transcriptionNote}</span>
          </div>
        )}
      </section>

      <div className="archive-doc-controls">
        <div className="archive-inline-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="ابحث داخل صفحات هذا المرجع..."
            value={docQuery}
            onChange={(e) => setDocQuery(e.target.value)}
            aria-label="البحث داخل الوثيقة"
          />
          {docQuery && (
            <button type="button" onClick={() => setDocQuery('')} aria-label="مسح">
              <X size={15} />
            </button>
          )}
        </div>

        <button
          type="button"
          className={`filter-chip ${imagesOnly ? 'active' : ''}`}
          onClick={() => setImagesOnly((v) => !v)}
        >
          <ImageIcon size={14} style={{ marginLeft: 5 }} />
          الصفحات المصوّرة فقط ({formatNumber(doc.imagePages)})
        </button>

        <span className="archive-visible-count">
          عرض {formatNumber(visiblePages.length)} من {formatNumber(doc.numPages)} صفحة
        </span>
      </div>

      <div className="archive-reader-layout">
        <aside className="archive-reader-toc" aria-label="فهرس صفحات الوثيقة">
          <div className="archive-toc-header">
            <List size={15} />
            <span>فهرس الصفحات ({formatNumber(visiblePages.length)})</span>
          </div>
          <div className="archive-toc-list">
            {visiblePages.map((p) => (
              <button
                key={p.page}
                type="button"
                className={`archive-toc-item ${targetPageParam === p.page ? 'active' : ''}`}
                onClick={() => jumpToPage(p.page)}
              >
                <span className="archive-toc-pnum">{formatNumber(p.page)}</span>
                <span className="archive-toc-label">{p.title}</span>
                {p.hasImage && <ImageIcon size={12} className="archive-toc-imgicon" />}
              </button>
            ))}
          </div>
        </aside>

        <div className="archive-pages-stream">
          {visiblePages.length === 0 ? (
            <div className="center-state library-empty">
              <Search size={34} opacity={0.4} />
              <strong>لا توجد صفحات مطابقة داخل هذا المرجع</strong>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setDocQuery('');
                  setImagesOnly(false);
                }}
              >
                إظهار جميع الصفحات
              </button>
            </div>
          ) : (
            visiblePages.map((p) => (
              <article
                key={p.page}
                id={`archive-page-${p.page}`}
                className={`archive-page-card ${targetPageParam === p.page ? 'highlighted' : ''}`}
              >
                <header className="archive-page-header">
                  <div className="archive-page-title-wrap">
                    <span className="library-pages-pill">صفحة {formatNumber(p.page)}</span>
                    <h2 className="archive-page-title">
                      <Highlight text={p.title} query={docQuery} />
                    </h2>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {p.wordCount > 0 && (
                      <button
                        type="button"
                        className="icon-btn bordered"
                        onClick={() => copyPageText(p)}
                        title="نسخ نص الصفحة"
                        aria-label={`نسخ نص صفحة ${p.page}`}
                      >
                        <Copy size={15} />
                      </button>
                    )}
                    {p.hasImage && p.imageUrl && (
                      <button
                        type="button"
                        className="icon-btn bordered"
                        onClick={() => openPageImage(p)}
                        title="تكبير صورة الصفحة"
                        aria-label={`تكبير صورة صفحة ${p.page}`}
                      >
                        <ZoomIn size={15} />
                      </button>
                    )}
                  </div>
                </header>

                <div className={`archive-page-content ${p.hasImage ? 'with-image' : ''}`}>
                  <div className="archive-page-text">
                    {p.blocks.length === 0 ? (
                      <p className="archive-empty-text">
                        صفحة لوحة مصوّرة / أطلس صور — اضغط على الصورة لتكبيرها ومطالعتها بدقة.
                      </p>
                    ) : (
                      p.blocks.map((block, bIdx) => {
                        if (block.type === 'heading') {
                          return (
                            <h3 key={bIdx} className="archive-block-heading">
                              <Highlight text={block.text} query={docQuery} />
                            </h3>
                          );
                        }
                        if (block.type === 'list') {
                          return (
                            <ul key={bIdx} className="archive-block-list">
                              {block.items.map((item, iIdx) => (
                                <li key={iIdx}>
                                  <Highlight text={item} query={docQuery} />
                                </li>
                              ))}
                            </ul>
                          );
                        }
                        return (
                          <p key={bIdx} className="archive-block-para">
                            <Highlight text={block.text} query={docQuery} />
                          </p>
                        );
                      })
                    )}
                  </div>

                  {p.hasImage && p.imageUrl && (
                    <figure className="archive-page-figure">
                      <button
                        type="button"
                        className="archive-figure-btn"
                        onClick={() => openPageImage(p)}
                        aria-label={`عرض صورة صفحة ${p.page} بالحجم الكامل`}
                      >
                        <img
                          src={p.imageUrl}
                          alt={`صفحة ${p.page} من ${doc.title}`}
                          loading="lazy"
                        />
                        <span className="archive-figure-hint">
                          <ZoomIn size={13} />
                          <span>تكبير اللوحة</span>
                        </span>
                      </button>
                    </figure>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {(prevDoc || nextDoc) && (
        <div className="prev-next-grid" style={{ marginTop: 28 }}>
          {prevDoc ? (
            <Link to={`/archive/${prevDoc.id}`} className="prev-next-card">
              <span className="prev-next-label">
                <ArrowRight size={14} /> المرجع السابق
              </span>
              <strong>{prevDoc.title}</strong>
            </Link>
          ) : (
            <div />
          )}
          {nextDoc ? (
            <Link to={`/archive/${nextDoc.id}`} className="prev-next-card" style={{ textAlign: 'left' }}>
              <span className="prev-next-label" style={{ justifyContent: 'flex-end' }}>
                المرجع التالي <ArrowLeft size={14} />
              </span>
              <strong>{nextDoc.title}</strong>
            </Link>
          ) : (
            <div />
          )}
        </div>
      )}
    </div>
  );
};
