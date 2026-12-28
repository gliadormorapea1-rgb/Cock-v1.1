import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookOpen, Clock, Image as ImageIcon, Table2, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMinutes, formatNumber } from '../utils/arabic';
import { CategoryBadge } from '../components/CategoryBadge';
import {
  clearLivestockBookmarks,
  LIVESTOCK_BOOKMARKS_EVENT,
  loadLivestockBookmarks,
  removeLivestockBookmark,
  type LivestockBookmark,
} from '../utils/livestockFavorites';

export interface FavoritesPageProps {
  domain?: 'poultry' | 'livestock';
}

const LivestockFavoritesView: React.FC = () => {
  const [items, setItems] = useState<LivestockBookmark[]>(() => loadLivestockBookmarks());

  useEffect(() => {
    const sync = () => setItems(loadLivestockBookmarks());
    window.addEventListener(LIVESTOCK_BOOKMARKS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LIVESTOCK_BOOKMARKS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <div className="page-container">
      <div className="part-header">
        <div>
          <div className="part-kicker">قسم الإنتاج الحيواني</div>
          <h1 className="part-title" style={{ fontSize: '1.75rem' }}>
            مفضلة مراجع الإنتاج الحيواني
          </h1>
          <p className="part-subtitle">تُحفظ جميع الصفحات والمراجع المحفوظة من أرشيف الإنتاج الحيواني تلقائياً على جهازك.</p>
        </div>
        <span className="part-count-pill">{formatNumber(items.length)} محفوظات</span>
      </div>

      <section style={{ marginBottom: 42 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <h2 style={{ fontSize: '1.22rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bookmark size={20} color="var(--rose)" />
            <span>الصفحات والمراجع المحفوظة ({formatNumber(items.length)})</span>
          </h2>
          {items.length > 0 && (
            <button
              type="button"
              className="btn-outline"
              style={{ fontSize: '0.82rem', padding: '6px 12px', color: 'var(--rose)' }}
              onClick={() => clearLivestockBookmarks()}
            >
              <Trash2 size={14} />
              مسح الكل
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div
            className="center-state"
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 18,
            }}
          >
            <Bookmark size={34} opacity={0.35} />
            <strong>لم تحفظ أي صفحة من الإنتاج الحيواني بعد</strong>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              افتح أي مرجع في أرشيف الإنتاج الحيواني واضغط على زر الحفظ للرجوع إليه بسرعة لاحقاً.
            </p>
            <Link to="/livestock/archive" className="btn-primary">
              تصفح أرشيف الإنتاج الحيواني
            </Link>
          </div>
        ) : (
          <div className="chapters-grid">
            {items.map((item) => (
              <article key={item.id} className="chapter-card">
                <Link to={item.url} className="chapter-card-body">
                  <div className="chapter-card-badges">
                    <span style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 700 }}>
                      الإنتاج الحيواني{item.page ? ` · صفحة ${formatNumber(item.page)}` : ''}
                    </span>
                  </div>
                  <h3 className="chapter-card-title">{item.title}</h3>
                  {item.subtitle && <p className="chapter-card-desc">{item.subtitle}</p>}
                  <div className="chapter-card-footer">
                    <span className="card-meta-item">
                      <BookOpen size={13} />
                      فتح الموضع المحفوظ
                    </span>
                  </div>
                </Link>
                <div style={{ padding: '0 16px 14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ fontSize: '0.78rem', padding: '6px 12px', color: 'var(--rose)' }}
                    onClick={() => removeLivestockBookmark(item.id)}
                  >
                    <Trash2 size={14} />
                    إزالة من المفضلة
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const FavoritesPage: React.FC<FavoritesPageProps> = ({ domain = 'poultry' }) => {
  const { manifest, bookmarks, toggleBookmark, chapterPositions, lastPosition } = useApp();

  const savedChapters = useMemo(() => {
    if (!manifest) return [];
    return bookmarks
      .map((slug) => manifest.chapters.find((c) => c.slug === slug))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [manifest, bookmarks]);

  const recentPositions = useMemo(() => {
    return Object.values(chapterPositions)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 10);
  }, [chapterPositions]);

  if (domain === 'livestock') {
    return <LivestockFavoritesView />;
  }

  return (
    <div className="page-container">
      <div className="part-header">
        <div>
          <div className="part-kicker">مكتبتك الشخصية</div>
          <h1 className="part-title" style={{ fontSize: '1.75rem' }}>
            المفضلة ومواضع القراءة المحفوظة
          </h1>
          <p className="part-subtitle">تُحفظ جميع الفصول المفضلة ومواضع القراءة تلقائياً على جهازك.</p>
        </div>
        <span className="part-count-pill">{formatNumber(savedChapters.length)} محفوظات</span>
      </div>

      {lastPosition && (
        <section className="resume-banner">
          <div className="resume-info">
            <span className="resume-kicker">
              <BookOpen size={15} />
              آخر موضع قراءة
            </span>
            <h2 className="resume-title">{lastPosition.title}</h2>
            <div className="resume-meta">
              التقدم: {formatNumber(lastPosition.scrollPercent)}٪
              {lastPosition.sectionTitle ? ` • ${lastPosition.sectionTitle}` : ''}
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
            استئناف القراءة
          </Link>
        </section>
      )}

      <section style={{ marginBottom: 42 }}>
        <h2 style={{ fontSize: '1.22rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bookmark size={20} color="var(--rose)" />
          <span>الفصول المفضلة ({formatNumber(savedChapters.length)})</span>
        </h2>

        {savedChapters.length === 0 ? (
          <div
            className="center-state"
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 18,
            }}
          >
            <Bookmark size={34} opacity={0.35} />
            <strong>لم تضف أي فصل إلى المفضلة بعد</strong>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              اضغط على أيقونة الحفظ في أي فصل لتصل إليه بسرعة لاحقاً.
            </p>
            <Link to="/poultry" className="btn-primary">
              تصفح أبواب الموسوعة
            </Link>
          </div>
        ) : (
          <div className="chapters-grid">
            {savedChapters.map((ch) => (
              <article key={ch.slug} className="chapter-card">
                <Link to={`/chapter/${ch.slug}`} className="chapter-card-body">
                  <div className="chapter-card-badges">
                    <CategoryBadge category={ch.category} />
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      فصل {formatNumber(ch.order)}
                    </span>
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
                <div style={{ padding: '0 16px 14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ fontSize: '0.78rem', padding: '6px 12px', color: 'var(--rose)' }}
                    onClick={() => toggleBookmark(ch.slug, ch.title)}
                  >
                    <Trash2 size={14} />
                    إزالة من المفضلة
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {recentPositions.length > 0 && (
        <section>
          <h2 style={{ fontSize: '1.22rem', marginBottom: 16 }}>
            سجل القراءة الأخير ({formatNumber(recentPositions.length)})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentPositions.map((pos) => (
              <Link
                key={pos.slug}
                to={`/chapter/${pos.slug}?resume=1`}
                state={{ resumeScrollY: pos.scrollY }}
                className="resume-banner"
                style={{ marginBottom: 0 }}
              >
                <div className="resume-info">
                  <div className="resume-title" style={{ fontSize: '0.98rem' }}>
                    {pos.title}
                  </div>
                  <div className="resume-meta">
                    {pos.sectionTitle ? `${pos.sectionTitle} • ` : ''}
                    التقدم: {formatNumber(pos.scrollPercent)}٪
                  </div>
                  <div className="mini-progress-track">
                    <div
                      className="mini-progress-fill"
                      style={{ width: `${Math.min(100, Math.max(3, pos.scrollPercent))}%` }}
                    />
                  </div>
                </div>
                <span className="btn-outline" style={{ fontSize: '0.82rem' }}>
                  متابعة
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
