import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Printer,
  Table2,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChapterData, ContentBlock } from '../types/encyclopedia';
import { loadChapter } from '../utils/dataLoader';
import { formatMinutes, formatNumber } from '../utils/arabic';
import { CategoryBadge } from '../components/CategoryBadge';
import { ChapterTable } from '../components/ChapterTable';
import { ChapterToc } from '../components/ChapterToc';
import { ChapterLearningStudio } from '../components/ChapterLearningStudio';

export const ChapterPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const {
    manifest,
    isBookmarked,
    toggleBookmark,
    readChapters,
    markAsRead,
    chapterPositions,
    updateReadingPosition,
    fontScale,
    changeFontScale,
    resetFontScale,
    openLightbox,
    setReadingProgress,
  } = useApp();

  const [chapter, setChapter] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeHeadingId, setActiveHeadingId] = useState('');
  const [showSavedPrompt, setShowSavedPrompt] = useState(false);

  const chapterRef = useRef<ChapterData | null>(null);
  chapterRef.current = chapter;

  const partInfo = useMemo(() => {
    if (!manifest || !chapter) return null;
    return manifest.parts.find((p) => p.id === chapter.partId) ?? null;
  }, [manifest, chapter]);

  const prevMeta = useMemo(
    () => manifest?.chapters.find((c) => c.slug === chapter?.prevSlug) ?? null,
    [manifest, chapter]
  );
  const nextMeta = useMemo(
    () => manifest?.chapters.find((c) => c.slug === chapter?.nextSlug) ?? null,
    [manifest, chapter]
  );

  // Load chapter JSON
  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setReadingProgress(0);
    setShowSavedPrompt(false);

    loadChapter(slug)
      .then((data) => {
        if (!active) return;
        setChapter(data);
        setLoading(false);
        document.title = `${data.title} | موسوعة أمراض الدواجن`;

        const anchor = searchParams.get('anchor');
        const resume = searchParams.get('resume') === '1';
        const stateScroll = (location.state as { resumeScrollY?: number } | null)?.resumeScrollY;
        const savedPos = chapterPositions[data.slug];

        window.setTimeout(() => {
          if (anchor) {
            const el = document.getElementById(anchor);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              return;
            }
          }
          if (resume && (stateScroll || savedPos?.scrollY)) {
            window.scrollTo({ top: stateScroll || savedPos.scrollY, behavior: 'smooth' });
            return;
          }
          window.scrollTo({ top: 0 });
          if (savedPos && savedPos.scrollPercent >= 5 && savedPos.scrollPercent < 96) {
            setShowSavedPrompt(true);
          }
        }, 90);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذّر تحميل الفصل');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  // Reset progress bar on unmount
  useEffect(() => {
    return () => {
      setReadingProgress(0);
      document.title = 'الموسوعة العلمية الشاملة في صحة وأمراض الدواجن';
    };
  }, [setReadingProgress]);

  // Track active heading & reading progress + throttled position save
  useEffect(() => {
    if (!chapter) return;

    let saveTimer: number | null = null;
    const headingEls = chapter.toc
      .map((t) => document.getElementById(t.id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 }
    );
    headingEls.forEach((el) => observer.observe(el));

    const onScroll = () => {
      const ch = chapterRef.current;
      if (!ch) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((y / docHeight) * 100))) : 0;
      setReadingProgress(pct);

      if (pct >= 88) {
        markAsRead(ch.slug);
      }

      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        if (y > 160) {
          // Find current visible section title
          let currentSecId = '';
          let currentSecTitle = '';
          for (const item of ch.toc) {
            const el = document.getElementById(item.id);
            if (el && el.getBoundingClientRect().top <= 160) {
              currentSecId = item.id;
              currentSecTitle = item.text;
            }
          }
          updateReadingPosition({
            slug: ch.slug,
            title: ch.title,
            partId: ch.partId,
            scrollY: Math.round(y),
            scrollPercent: pct,
            sectionId: currentSecId,
            sectionTitle: currentSecTitle,
            updatedAt: Date.now(),
          });
        }
      }, 650);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (saveTimer) window.clearTimeout(saveTimer);
    };
  }, [chapter, markAsRead, setReadingProgress, updateReadingPosition]);

  const handleSaveManual = () => {
    if (!chapter) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.round(window.scrollY);
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((y / docHeight) * 100))) : 0;
    const activeItem = chapter.toc.find((t) => t.id === activeHeadingId);
    updateReadingPosition(
      {
        slug: chapter.slug,
        title: chapter.title,
        partId: chapter.partId,
        scrollY: y,
        scrollPercent: pct,
        sectionId: activeItem?.id ?? '',
        sectionTitle: activeItem?.text ?? '',
        updatedAt: Date.now(),
      },
      true
    );
  };

  const jumpToHeading = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveHeadingId(id);
    }
  }, []);

  const imageIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    chapter?.images.forEach((img, idx) => map.set(img.id, idx));
    return map;
  }, [chapter]);

  const renderBlock = (block: ContentBlock, idx: number) => {
    switch (block.type) {
      case 'heading': {
        if (block.level <= 2) {
          return (
            <h2 key={block.id || idx} id={block.id} className="content-h2">
              {block.text}
            </h2>
          );
        }
        if (block.level === 3) {
          return (
            <h3 key={block.id || idx} id={block.id} className="content-h3">
              {block.text}
            </h3>
          );
        }
        return (
          <h4 key={block.id || idx} id={block.id} className="content-h4">
            {block.text}
          </h4>
        );
      }

      case 'paragraph':
        return (
          <p key={block.id || idx} id={block.id} className="content-p">
            {block.text}
          </p>
        );

      case 'callout':
        return (
          <aside key={block.id || idx} id={block.id} className="content-callout">
            <AlertCircle size={20} />
            <div>{block.text}</div>
          </aside>
        );

      case 'list': {
        const Tag = block.ordered ? 'ol' : 'ul';
        return (
          <Tag key={`list-${idx}`} className="content-list">
            {block.items.map((item, i) => (
              <li key={i} className={item.level > 0 ? 'nested-1' : ''}>
                {item.text}
              </li>
            ))}
          </Tag>
        );
      }

      case 'table':
        return <ChapterTable key={block.id || idx} table={block} />;

      case 'image': {
        const lbIdx = imageIndexMap.get(block.id) ?? 0;
        return (
          <figure key={`${block.id}-${idx}`} className="content-figure">
            <button
              type="button"
              className="figure-img-btn"
              onClick={() => chapter && openLightbox(chapter.images, lbIdx)}
              aria-label={`تكبير الصورة: ${block.caption}`}
            >
              <img
                src={block.src}
                alt={block.caption}
                width={block.width}
                height={block.height}
                loading="lazy"
              />
              <span className="zoom-hint-pill">
                <ZoomIn size={13} />
                تكبير
              </span>
            </button>
            <figcaption className="figure-caption">
              <span>{block.caption}</span>
              <span style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                {lbIdx + 1} / {chapter?.images.length ?? 1}
              </span>
            </figcaption>
          </figure>
        );
      }

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="center-state" style={{ minHeight: '60vh' }}>
        <div className="spinner" />
        <span>جارٍ تحميل الفصل الكامل...</span>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="page-container">
        <div className="center-state">
          <AlertCircle size={36} color="var(--rose)" />
          <strong>{error ?? 'الفصل غير موجود'}</strong>
          <Link to="/" className="btn-primary">
            العودة إلى الرئيسية
          </Link>
        </div>
      </div>
    );
  }

  const saved = isBookmarked(chapter.slug);
  const isRead = readChapters.includes(chapter.slug);
  const savedPos = chapterPositions[chapter.slug];

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="مسار التنقل">
        <Link to="/">الرئيسية</Link>
        <ChevronLeft size={14} />
        {partInfo && (
          <>
            <span>{partInfo.title}</span>
            <ChevronLeft size={14} />
          </>
        )}
        <span style={{ color: 'var(--text)', fontWeight: 700 }}>{chapter.title}</span>
      </nav>

      <header className="chapter-hero">
        <div className="chapter-hero-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <CategoryBadge category={chapter.category} short={false} />
            <span className="chapter-order-tag">الفصل رقم {formatNumber(chapter.order)}</span>
            {isRead && (
              <span className="read-chip">
                <BookOpenCheck size={14} />
                مقروء
              </span>
            )}
          </div>
        </div>

        <h1 className="chapter-main-title">{chapter.title}</h1>
        <p className="chapter-en-title">{chapter.titleEn}</p>
        <p className="chapter-lead">{chapter.description}</p>

        <div className="chapter-stats-row">
          <span className="card-meta-item">
            <Clock size={15} />
            {formatMinutes(chapter.stats.readingMinutes)}
          </span>
          <span className="card-meta-item">
            <FileText size={15} />
            {formatNumber(chapter.stats.words)} كلمة
          </span>
          <span className="card-meta-item">
            <ImageIcon size={15} />
            {formatNumber(chapter.stats.images)} صورة علمية
          </span>
          <span className="card-meta-item">
            <Table2 size={15} />
            {formatNumber(chapter.stats.tables)} جدول علمي
          </span>
        </div>

        <div className="chapter-actions-bar">
          <div className="chapter-actions-group">
            <button
              type="button"
              className={`btn-outline ${saved ? 'active' : ''}`}
              onClick={() => toggleBookmark(chapter.slug, chapter.title)}
            >
              {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
              <span>{saved ? 'محفوظ في المفضلة' : 'إضافة للمفضلة'}</span>
            </button>

            <button type="button" className="btn-outline" onClick={handleSaveManual}>
              <BookOpenCheck size={16} />
              <span>حفظ موضع القراءة</span>
            </button>

            <button type="button" className="btn-outline" onClick={() => window.print()}>
              <Printer size={16} />
              <span>طباعة / PDF</span>
            </button>
          </div>

          <div className="font-control" role="group" aria-label="التحكم في حجم الخط">
            <button type="button" onClick={() => changeFontScale(0.08)} title="تكبير الخط">
              A+
            </button>
            <button type="button" onClick={resetFontScale} title="الحجم الافتراضي">
              <span>{Math.round(fontScale * 100)}%</span>
            </button>
            <button type="button" onClick={() => changeFontScale(-0.08)} title="تصغير الخط">
              A-
            </button>
          </div>
        </div>
      </header>

      <ChapterLearningStudio chapter={chapter} />

      {showSavedPrompt && savedPos && (
        <div className="saved-pos-notice">
          <span>
            لديك موضع قراءة محفوظ في هذا الفصل عند نسبة{' '}
            <strong>{formatNumber(savedPos.scrollPercent)}٪</strong>
            {savedPos.sectionTitle ? ` («${savedPos.sectionTitle}»)` : ''}.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
              onClick={() => {
                window.scrollTo({ top: savedPos.scrollY, behavior: 'smooth' });
                setShowSavedPrompt(false);
              }}
            >
              الانتقال إلى موضعك
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '7px 12px', fontSize: '0.82rem' }}
              onClick={() => setShowSavedPrompt(false)}
            >
              إخفاء
            </button>
          </div>
        </div>
      )}

      <div className="chapter-layout">
        <div style={{ minWidth: 0 }}>
          <ChapterToc
            toc={chapter.toc}
            activeId={activeHeadingId}
            onJump={jumpToHeading}
            variant="mobile"
          />

          <article className="article-card">
            {chapter.blocks.map((block, idx) => renderBlock(block, idx))}
          </article>

          {chapter.images.length > 0 && (
            <section className="gallery-section" aria-label="معرض صور الفصل">
              <h2 className="gallery-title">
                <ImageIcon size={20} color="var(--primary)" />
                <span>معرض جميع صور الفصل ({formatNumber(chapter.images.length)})</span>
              </h2>
              <div className="gallery-grid">
                {chapter.images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    className="gallery-item"
                    onClick={() => openLightbox(chapter.images, i)}
                    title={img.caption}
                  >
                    <img src={img.src} alt={img.caption} loading="lazy" />
                    <span className="gallery-num">
                      <Maximize2 size={10} style={{ display: 'inline', marginLeft: 3 }} />
                      {i + 1}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <nav className="prev-next-grid" aria-label="التنقل بين الفصول">
            {prevMeta ? (
              <Link to={`/chapter/${prevMeta.slug}`} className="pn-card prev">
                <span className="pn-label">
                  <ChevronRight size={16} />
                  الفصل السابق
                </span>
                <span className="pn-title">
                  {formatNumber(prevMeta.order)}. {prevMeta.title}
                </span>
              </Link>
            ) : (
              <Link to="/" className="pn-card prev">
                <span className="pn-label">
                  <ChevronRight size={16} />
                  العودة
                </span>
                <span className="pn-title">الصفحة الرئيسية للموسوعة</span>
              </Link>
            )}

            {nextMeta ? (
              <Link to={`/chapter/${nextMeta.slug}`} className="pn-card next">
                <span className="pn-label">
                  الفصل التالي
                  <ChevronLeft size={16} />
                </span>
                <span className="pn-title">
                  {formatNumber(nextMeta.order)}. {nextMeta.title}
                </span>
              </Link>
            ) : (
              <Link to="/" className="pn-card next">
                <span className="pn-label">
                  الختام
                  <ChevronLeft size={16} />
                </span>
                <span className="pn-title">تصفح جميع أبواب الموسوعة</span>
              </Link>
            )}
          </nav>
        </div>

        <ChapterToc
          toc={chapter.toc}
          activeId={activeHeadingId}
          onJump={jumpToHeading}
          variant="desktop"
        />
      </div>
    </div>
  );
};
