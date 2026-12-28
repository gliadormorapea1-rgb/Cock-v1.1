import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  PDF_CATEGORIES,
  PDF_CATEGORY_MAP,
  PDF_LIBRARY,
  PDF_TOTAL_PAGES,
  type PdfCategoryKey,
  type PdfResource,
} from '../data/pdfLibrary';
import { formatNumber, normalizeArabic } from '../utils/arabic';

export const LibraryPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | PdfCategoryKey>('all');
  const [query, setQuery] = useState('');
  const [expandedOutlines, setExpandedOutlines] = useState<Record<string, boolean>>({});
  const [activeDoc, setActiveDoc] = useState<PdfResource | null>(null);

  const normQuery = useMemo(() => normalizeArabic(query), [query]);

  // Close PDF viewer modal with Escape key and lock background scroll
  useEffect(() => {
    if (!activeDoc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeDoc]);

  const filteredDocs = useMemo(() => {
    return PDF_LIBRARY.filter((doc) => {
      if (selectedCategory !== 'all' && !doc.categories.includes(selectedCategory)) {
        return false;
      }
      if (!normQuery) return true;
      const haystack = normalizeArabic(
        [
          doc.title,
          doc.titleEn,
          doc.description,
          ...doc.tags,
          ...doc.outline.map((o) => `${o.title} ${o.details}`),
        ].join(' ')
      );
      return haystack.includes(normQuery);
    });
  }, [selectedCategory, normQuery]);

  const groupedSections = useMemo(() => {
    if (selectedCategory !== 'all' || normQuery) return null;
    return PDF_CATEGORIES.map((cat) => ({
      category: cat,
      docs: PDF_LIBRARY.filter((d) => d.primaryCategory === cat.key),
    })).filter((group) => group.docs.length > 0);
  }, [selectedCategory, normQuery]);

  const toggleOutline = (id: string) => {
    setExpandedOutlines((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderDocCard = (doc: PdfResource) => {
    const isExpanded = !!expandedOutlines[doc.id];
    const primaryCat = PDF_CATEGORY_MAP[doc.primaryCategory];

    return (
      <article
        key={doc.id}
        className="library-card"
        style={{ '--doc-accent': primaryCat.color } as React.CSSProperties}
      >
        <div className="library-card-top">
          <div className="library-doc-icon" aria-hidden="true">
            <FileText size={22} />
            <span className="library-doc-index">{formatNumber(doc.order)}</span>
          </div>

          <div className="library-badges">
            {doc.categories.map((catKey) => {
              const meta = PDF_CATEGORY_MAP[catKey];
              return (
                <span key={catKey} className={`cat-badge ${meta.badgeClass}`}>
                  {meta.shortLabel}
                </span>
              );
            })}
            {doc.isCombined && <span className="library-meta-pill combined">ملف مزدوج</span>}
            {doc.hasAtlas && <span className="library-meta-pill atlas">يضم أطلس صور</span>}
          </div>

          <span className="library-pages-pill">{formatNumber(doc.pages)} صفحة</span>
        </div>

        <div className="library-card-body">
          <h3 className="library-card-title">{doc.title}</h3>
          <p className="library-card-en" dir="ltr">
            {doc.titleEn}
          </p>
          <p className="library-card-desc">{doc.description}</p>

          {doc.sourceNote && (
            <div className="library-source-note" role="note">
              <AlertTriangle size={15} />
              <span>{doc.sourceNote}</span>
            </div>
          )}

          <div className="library-tags">
            {doc.tags.map((tag) => (
              <span key={tag} className="library-tag">
                {tag}
              </span>
            ))}
          </div>

          <div className="library-outline-wrap">
            <button
              type="button"
              className="library-outline-toggle"
              onClick={() => toggleOutline(doc.id)}
              aria-expanded={isExpanded}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <BookOpen size={15} />
                <span>فهرس المحتويات الداخلي ({formatNumber(doc.outline.length)} محاور)</span>
              </span>
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {isExpanded && (
              <ul className="library-outline-list">
                {doc.outline.map((item, idx) => (
                  <li key={`${doc.id}-sec-${idx}`} className="library-outline-item">
                    <div className="library-outline-head">
                      <strong>{item.title}</strong>
                      <span className="library-outline-pages">{item.pages}</span>
                    </div>
                    <p>{item.details}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="library-card-actions" style={{ flexWrap: 'wrap' }}>
          {doc.hasArchive !== false && (
            <Link
              to={`/archive/${doc.id}`}
              className="btn-primary library-action-btn"
            >
              <BookOpenText size={16} />
              <span>النص المفرّغ والصور</span>
            </Link>
          )}

          <button
            type="button"
            className={`${doc.hasArchive === false ? 'btn-primary' : 'btn-outline'} library-action-btn`}
            onClick={() => setActiveDoc(doc)}
          >
            <Eye size={16} />
            <span>معاينة PDF</span>
          </button>

          <a
            href={doc.fileUrl}
            download={doc.downloadName}
            className="btn-outline library-action-btn"
          >
            <Download size={16} />
            <span>تحميل</span>
          </a>
        </div>
      </article>
    );
  };

  return (
    <div className="page-container">
      <section className="hero-card library-hero">
        <div className="hero-kicker">
          <Sparkles size={15} />
          <span>قسم الدواجن فقط • مفصول تماماً عن مكتبة الإنتاج الحيواني</span>
        </div>

        <h1 className="hero-title">مكتبة مراجع وملفات الدواجن (PDF)</h1>
        <p className="hero-subtitle">
          تضم هذه المكتبة جميع المراجع والمحاضرات الخاصة بالدواجن فقط، مصنفةً حسب الموضوع مع فهرس
          داخلي لكل ملف وإمكانية البحث السريع والمعاينة المباشرة أو التحميل بصيغة PDF.
        </p>

        <div className="library-search-wrap">
          <Search size={18} className="library-search-icon" />
          <input
            type="search"
            className="library-search-input"
            placeholder="ابحث في مراجع الدواجن (مثل: تغذية، طاقة، بروتين، IB، سالمونيلا، Deventer، PCR)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="البحث في مكتبة ملفات الدواجن PDF"
          />
          {query && (
            <button
              type="button"
              className="library-search-clear"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="hero-stats-grid library-stats-grid">
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(PDF_LIBRARY.length)}</div>
            <div className="hero-stat-label">ملفات PDF منظمة</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(PDF_TOTAL_PAGES)}</div>
            <div className="hero-stat-label">صفحة علمية ومصوّرة</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(PDF_CATEGORIES.length)}</div>
            <div className="hero-stat-label">أقسام وتصنيفات</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">
              {formatNumber(PDF_LIBRARY.reduce((s, d) => s + d.outline.length, 0))}
            </div>
            <div className="hero-stat-label">محوراً مفهرساً</div>
          </div>
        </div>
      </section>

      <div className="filter-bar" role="group" aria-label="تصفية ملفات المكتبة حسب التصنيف">
        <button
          type="button"
          className={`filter-chip ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          الكل ({formatNumber(PDF_LIBRARY.length)})
        </button>
        {PDF_CATEGORIES.map((cat) => {
          const count = PDF_LIBRARY.filter((d) => d.categories.includes(cat.key)).length;
          return (
            <button
              key={cat.key}
              type="button"
              className={`filter-chip ${selectedCategory === cat.key ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.key)}
            >
              {cat.shortLabel} ({formatNumber(count)})
            </button>
          );
        })}
      </div>

      {groupedSections ? (
        groupedSections.map(({ category, docs }) => (
          <section key={category.key} className="part-section" id={`pdf-cat-${category.key}`}>
            <div className="part-header">
              <div className="part-header-right">
                <div className="part-icon-box" style={{ backgroundColor: category.color }}>
                  <FolderKanban size={22} />
                </div>
                <div>
                  <div className="part-kicker">قسم مرجعي منظّم</div>
                  <h2 className="part-title">{category.label}</h2>
                  <p className="part-subtitle">{category.description}</p>
                </div>
              </div>
              <span className="part-count-pill">
                {formatNumber(docs.length)} {docs.length === 1 ? 'ملف' : docs.length === 2 ? 'ملفان' : 'ملفات'} •{' '}
                {formatNumber(docs.reduce((s, d) => s + d.pages, 0))} صفحة
              </span>
            </div>

            <div className="library-grid">{docs.map(renderDocCard)}</div>
          </section>
        ))
      ) : filteredDocs.length === 0 ? (
        <div className="center-state library-empty">
          <Layers size={36} opacity={0.4} />
          <strong>لا توجد ملفات مطابقة لبحثك</strong>
          <span>جرّب البحث بكلمة أخرى أو اختر تصنيف «الكل».</span>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
          >
            إعادة تعيين التصفية
          </button>
        </div>
      ) : (
        <section className="part-section">
          <div className="library-results-bar">
            <span>
              عرض {formatNumber(filteredDocs.length)} من أصل {formatNumber(PDF_LIBRARY.length)} ملفات
              {selectedCategory !== 'all' ? ` • تصنيف: ${PDF_CATEGORY_MAP[selectedCategory].label}` : ''}
            </span>
          </div>
          <div className="library-grid">{filteredDocs.map(renderDocCard)}</div>
        </section>
      )}

      {activeDoc && (
        <div
          className="pdf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-modal-title"
          onClick={() => setActiveDoc(null)}
        >
          <div className="pdf-modal-shell" onClick={(e) => e.stopPropagation()}>
            <div className="pdf-modal-header">
              <div className="pdf-modal-title-wrap">
                <h2 id="pdf-modal-title">{activeDoc.title}</h2>
                <span>
                  {activeDoc.titleEn} • {formatNumber(activeDoc.pages)} صفحة
                </span>
              </div>
              <div className="pdf-modal-actions">
                <a
                  href={activeDoc.fileUrl}
                  download={activeDoc.downloadName}
                  className="btn-primary pdf-modal-btn"
                >
                  <Download size={15} />
                  <span>تحميل</span>
                </a>
                <a
                  href={activeDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline pdf-modal-btn"
                  title="فتح الرابط المباشر للملف"
                >
                  <ExternalLink size={15} />
                  <span className="pdf-hide-sm">فتح مباشر</span>
                </a>
                <button
                  type="button"
                  className="icon-btn bordered"
                  onClick={() => setActiveDoc(null)}
                  aria-label="إغلاق المعاينة"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {activeDoc.sourceNote && (
              <div className="pdf-modal-note">
                <AlertTriangle size={14} />
                <span>{activeDoc.sourceNote}</span>
              </div>
            )}

            <div className="pdf-modal-frame-wrap">
              <iframe
                src={`${activeDoc.fileUrl}#view=FitH`}
                title={activeDoc.title}
                className="pdf-modal-frame"
              />
              <div className="pdf-modal-fallback">
                <span>إذا لم تظهر المعاينة داخل متصفح الهاتف، يمكنك</span>
                <a href={activeDoc.fileUrl} download={activeDoc.downloadName}>
                  تحميل الملف مباشرة
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
