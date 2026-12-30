import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bookmark,
  BookOpen,
  BookOpenText,
  Brain,
  MessageCircle,
  CheckCircle2,
  Clock,
  Egg,
  FileText,
  Image as ImageIcon,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Table2,
  Wheat,
  Wind,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CategoryKey } from '../types/encyclopedia';
import { CATEGORY_META, formatMinutes, formatNumber } from '../utils/arabic';
import { PDF_LIBRARY, PDF_TOTAL_PAGES } from '../data/pdfLibrary';
import { CategoryBadge } from '../components/CategoryBadge';

function PartIcon({ icon, size = 24 }: { icon: string; size?: number }) {
  switch (icon) {
    case 'shield':
      return <Shield size={size} />;
    case 'wind':
      return <Wind size={size} />;
    case 'activity':
      return <Activity size={size} />;
    case 'brain':
      return <Brain size={size} />;
    case 'egg':
      return <Egg size={size} />;
    default:
      return <BookOpen size={size} />;
  }
}

export const HomePage: React.FC = () => {
  const { manifest, loading, error, bookmarks, toggleBookmark, readChapters, lastPosition } =
    useApp();
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryKey>('all');
  const [heroQuery, setHeroQuery] = useState('');
  const navigate = useNavigate();

  const filteredParts = useMemo(() => {
    if (!manifest) return [];
    return manifest.parts
      .map((part) => {
        const chapters = manifest.chapters.filter((ch) => {
          if (ch.partId !== part.id) return false;
          if (categoryFilter === 'all') return true;
          return ch.category === categoryFilter;
        });
        return { part, chapters };
      })
      .filter((g) => g.chapters.length > 0);
  }, [manifest, categoryFilter]);

  if (loading) {
    return (
      <div className="center-state" style={{ minHeight: '60vh' }}>
        <div className="spinner" />
        <span>جارٍ تحميل فهرس الموسوعة...</span>
      </div>
    );
  }

  if (error || !manifest) {
    return (
      <div className="center-state" style={{ minHeight: '50vh' }}>
        <strong>{error ?? 'تعذّر تحميل بيانات الموسوعة'}</strong>
      </div>
    );
  }

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(heroQuery.trim())}`);
    } else {
      navigate('/search');
    }
  };

  return (
    <div className="page-container">
      <section className="hero-card">
        <div className="hero-kicker">
          <Sparkles size={15} />
          <span>موسوعة علمية مرجعية متكاملة • محتوى كامل دون اختصار</span>
        </div>

        <h1 className="hero-title">{manifest.title}</h1>
        <p className="hero-subtitle">{manifest.subtitle}</p>

        <form className="hero-search-form" onSubmit={handleHeroSearch}>
          <input
            type="search"
            className="hero-search-input"
            placeholder="ابحث داخل جميع الفصول عن مرض، عرض، آفة تشريحية، أو لقاح..."
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
          />
          <button type="submit" className="hero-search-submit">
            <Search size={18} />
            <span>بحث شامل</span>
          </button>
        </form>

        <div className="hero-stats-grid">
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.parts)}</div>
            <div className="hero-stat-label">أبواب علمية رئيسية</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.chapters)}</div>
            <div className="hero-stat-label">فصلاً مستقلاً</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.uniqueImages)}</div>
            <div className="hero-stat-label">صورة علمية وتشريحية</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.tables)}</div>
            <div className="hero-stat-label">جدولاً ومقارنة علمية</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(manifest.stats.words)}</div>
            <div className="hero-stat-label">كلمة علمية موثقة</div>
          </div>
        </div>
      </section>

      <section
        aria-label="المساعد الحواري الذكي"
        style={{
          margin: '18px 0',
          padding: '18px 20px',
          borderRadius: 16,
          border: '1px solid var(--primary)',
          background: 'linear-gradient(110deg, var(--primary-soft), var(--bg-elevated))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 13, minWidth: 220 }}>
          <div style={{ width: 48, height: 48, flexShrink: 0, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--primary)', color: '#fff' }}>
            <MessageCircle size={25} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)', marginBottom: 4 }}>المساعد الذكي متاح الآن</div>
            <h2 style={{ margin: 0, fontSize: 18 }}>اسأل مساعد الدواجن AI</h2>
            <p style={{ margin: '5px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              دردشة علمية لشرح الأمراض والتشريح والتغذية والتحصينات ومناقشة الحالات.
            </p>
          </div>
        </div>
        <Link to="/assistant" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', padding: '11px 17px' }}>
          <MessageCircle size={17} />
          افتح المحادثة الآن
        </Link>
      </section>

      {lastPosition && (
        <section className="resume-banner" aria-label="استئناف آخر موضع قراءة">
          <div className="resume-info">
            <span className="resume-kicker">
              <BookOpen size={15} />
              آخر موضع قراءة محفوظ
            </span>
            <h2 className="resume-title">{lastPosition.title}</h2>
            <div className="resume-meta">
              {lastPosition.sectionTitle ? `القسم: ${lastPosition.sectionTitle} • ` : ''}
              التقدم: {formatNumber(lastPosition.scrollPercent)}٪
            </div>
            <div className="mini-progress-track">
              <div
                className="mini-progress-fill"
                style={{ width: `${Math.min(100, Math.max(4, lastPosition.scrollPercent))}%` }}
              />
            </div>
          </div>
          <Link
            to={`/chapter/${lastPosition.slug}?resume=1`}
            state={{ resumeScrollY: lastPosition.scrollY }}
            className="btn-primary"
          >
            <BookOpen size={17} />
            <span>استئناف القراءة الآن</span>
          </Link>
        </section>
      )}

      <section className="home-library-banner" aria-label="قسم مكتبة المراجع والملفات PDF">
        <div className="home-library-banner-right">
          <div className="home-library-icon" aria-hidden="true">
            <FileText size={24} />
          </div>
          <div>
            <div className="home-library-kicker">
              <Sparkles size={14} />
              <span>قسم جديد منظّم</span>
            </div>
            <h2 className="home-library-title">مكتبة المراجع والملفات العلمية (PDF)</h2>
            <p className="home-library-desc">
              {formatNumber(PDF_LIBRARY.length)} مراجع ومحاضرات مصنفة في {formatNumber(4)} أقسام رئيسية
              بإجمالي {formatNumber(PDF_TOTAL_PAGES)} صفحة — مع فهرس داخلي لكل ملف ومعاينة وتحميل مباشر.
            </p>
          </div>
        </div>
        <div className="home-library-actions">
          <Link to="/poultry/diseases" className="btn-primary home-library-cta">
            <ImageIcon size={17} />
            <span>أطلس الأمراض والصور</span>
          </Link>
          <Link to="/diagnosis" className="btn-primary home-library-cta">
            <Stethoscope size={17} />
            <span>برنامج التشخيص التفريقي</span>
          </Link>
          <Link to="/programs" className="btn-primary home-library-cta">
            <ShieldCheck size={17} />
            <span>التحصين والتطهير والطوارئ</span>
          </Link>
          <Link to="/feed-formulation" className="btn-primary home-library-cta">
            <Wheat size={17} />
            <span>التغذية وتركيب العلائق</span>
          </Link>
          <Link to="/smart" className="btn-outline home-library-cta">
            <Brain size={17} />
            <span>القسم الذكي وتحليل الحالات</span>
          </Link>
          <Link to="/studio" className="btn-outline home-library-cta">
            <Sparkles size={17} />
            <span>استوديو المحتوى التعليمي</span>
          </Link>
          <Link to="/archive" className="btn-outline home-library-cta">
            <BookOpenText size={17} />
            <span>الأرشيف المفرّغ</span>
          </Link>
          <Link to="/library" className="btn-outline home-library-cta">
            <FileText size={17} />
            <span>ملفات الـ PDF</span>
          </Link>
        </div>
      </section>

      <div className="filter-bar" role="group" aria-label="تصفية الفصول حسب النوع">
        <button
          type="button"
          className={`filter-chip ${categoryFilter === 'all' ? 'active' : ''}`}
          onClick={() => setCategoryFilter('all')}
        >
          الكل ({formatNumber(manifest.chapters.length)})
        </button>
        {(Object.keys(CATEGORY_META) as CategoryKey[]).map((key) => {
          const count = manifest.chapters.filter((c) => c.category === key).length;
          if (!count) return null;
          return (
            <button
              key={key}
              type="button"
              className={`filter-chip ${categoryFilter === key ? 'active' : ''}`}
              onClick={() => setCategoryFilter(key)}
            >
              {CATEGORY_META[key].shortLabel} ({formatNumber(count)})
            </button>
          );
        })}
      </div>

      {filteredParts.map(({ part, chapters }) => (
        <section className="part-section" key={part.id} id={`part-${part.id}`}>
          <div className="part-header">
            <div className="part-header-right">
              <div className="part-icon-box" style={{ backgroundColor: part.color }}>
                <PartIcon icon={part.icon} size={24} />
              </div>
              <div>
                <div className="part-kicker">الباب {formatNumber(part.order)}</div>
                <h2 className="part-title">{part.title}</h2>
                <p className="part-subtitle">{part.subtitle}</p>
              </div>
            </div>
            <span className="part-count-pill">{formatNumber(chapters.length)} فصول</span>
          </div>

          <div className="chapters-grid">
            {chapters.map((ch) => {
              const saved = bookmarks.includes(ch.slug);
              const isRead = readChapters.includes(ch.slug);
              return (
                <article key={ch.slug} className="chapter-card">
                  <Link to={`/chapter/${ch.slug}`} className="chapter-card-media">
                    {ch.thumbnail ? (
                      <img
                        src={ch.thumbnail}
                        alt={ch.title}
                        loading="lazy"
                        className="chapter-card-img"
                      />
                    ) : (
                      <div
                        className="chapter-card-placeholder"
                        style={{
                          background: `linear-gradient(135deg, ${part.color}, #0f172a)`,
                        }}
                      >
                        <PartIcon icon={part.icon} size={44} />
                      </div>
                    )}
                    <span className="chapter-num-pill">فصل {formatNumber(ch.order)}</span>
                  </Link>

                  <button
                    type="button"
                    className={`card-bookmark-btn ${saved ? 'saved' : ''}`}
                    onClick={() => toggleBookmark(ch.slug, ch.title)}
                    aria-label={saved ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                    title={saved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                  >
                    <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                  </button>

                  <Link to={`/chapter/${ch.slug}`} className="chapter-card-body">
                    <div className="chapter-card-badges">
                      <CategoryBadge category={ch.category} />
                      {isRead && (
                        <span className="read-chip">
                          <CheckCircle2 size={13} />
                          تمت القراءة
                        </span>
                      )}
                    </div>

                    <h3 className="chapter-card-title">{ch.title}</h3>
                    <p className="chapter-card-en">{ch.titleEn}</p>
                    <p className="chapter-card-desc">{ch.description}</p>

                    <div className="chapter-card-footer">
                      <span className="card-meta-item">
                        <Clock size={13} />
                        {formatMinutes(ch.stats.readingMinutes)}
                      </span>
                      <span className="card-meta-item">
                        <ImageIcon size={13} />
                        {formatNumber(ch.stats.images)}
                      </span>
                      <span className="card-meta-item">
                        <Table2 size={13} />
                        {formatNumber(ch.stats.tables)}
                      </span>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};
