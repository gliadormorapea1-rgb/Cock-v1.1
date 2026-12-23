import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Bookmark,
  BookOpenText,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  FileText,
  Home,
  Search,
  Star,
  Image as ImageIcon,
  ShieldCheck,
  Stethoscope,
  BrainCircuit,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizeArabic } from '../utils/arabic';

export const Sidebar: React.FC = () => {
  const { manifest, bookmarks, readChapters, sidebarOpen, setSidebarOpen } = useApp();
  const location = useLocation();
  const { slug: activeSlug } = useParams<{ slug?: string }>();
  const [tab, setTab] = useState<'all' | 'favs'>('all');
  const [filterText, setFilterText] = useState('');
  const [expandedParts, setExpandedParts] = useState<Record<string, boolean>>({});

  // Auto-expand the part containing the active chapter
  useEffect(() => {
    if (!manifest) return;
    if (activeSlug) {
      const ch = manifest.chapters.find((c) => c.slug === activeSlug);
      if (ch) {
        setExpandedParts((prev) => ({ ...prev, [ch.partId]: true }));
        return;
      }
    }
    if (Object.keys(expandedParts).length === 0 && manifest.parts.length > 0) {
      setExpandedParts({ [manifest.parts[0].id]: true, [manifest.parts[1]?.id ?? '']: true });
    }
  }, [manifest, activeSlug]);

  const normFilter = useMemo(() => normalizeArabic(filterText), [filterText]);

  const grouped = useMemo(() => {
    if (!manifest) return [];
    return manifest.parts
      .map((part) => {
        const chapters = manifest.chapters.filter((ch) => {
          if (ch.partId !== part.id) return false;
          if (tab === 'favs' && !bookmarks.includes(ch.slug)) return false;
          if (!normFilter) return true;
          const hay = normalizeArabic(`${ch.title} ${ch.titleEn}`);
          return hay.includes(normFilter);
        });
        return { part, chapters };
      })
      .filter((g) => g.chapters.length > 0);
  }, [manifest, tab, bookmarks, normFilter]);

  const togglePart = (partId: string) => {
    setExpandedParts((prev) => ({ ...prev, [partId]: !prev[partId] }));
  };

  const closeOnMobile = () => {
    if (window.innerWidth <= 960) {
      setSidebarOpen(false);
    }
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`} aria-label="فهرس الموسوعة">
        <div className="sidebar-top">
          <div className="sidebar-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={`sidebar-tab ${tab === 'all' ? 'active' : ''}`}
              onClick={() => setTab('all')}
            >
              جميع الفصول
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'favs'}
              className={`sidebar-tab ${tab === 'favs' ? 'active' : ''}`}
              onClick={() => setTab('favs')}
            >
              المفضلة ({bookmarks.length})
            </button>
          </div>

          <div className="sidebar-filter-wrap">
            <Search size={15} />
            <input
              type="search"
              className="sidebar-filter-input"
              placeholder="تصفية الفصول..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </div>
        </div>

        <nav className="sidebar-scroll">
          <Link
            to="/"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            <Home size={17} />
            <span>الصفحة الرئيسية</span>
          </Link>

          <Link
            to="/diagnosis"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/diagnosis' ? 'active' : ''}`}
          >
            <Stethoscope size={17} />
            <span>برنامج التشخيص التفريقي</span>
          </Link>

          <Link
            to="/smart"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/smart' ? 'active' : ''}`}
          >
            <BrainCircuit size={17} />
            <span>القسم الذكي</span>
          </Link>

          <Link
            to="/programs"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/programs' ? 'active' : ''}`}
          >
            <ShieldCheck size={17} />
            <span>التحصين والتطهير والطوارئ</span>
          </Link>

          <Link
            to="/archive"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname.startsWith('/archive') ? 'active' : ''}`}
          >
            <BookOpenText size={17} />
            <span>الأرشيف المفرّغ (نصوص وصور)</span>
          </Link>

          <Link
            to="/library"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/library' ? 'active' : ''}`}
          >
            <FileText size={17} />
            <span>مكتبة المراجع (PDF)</span>
          </Link>

          <Link
            to="/favorites"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/favorites' ? 'active' : ''}`}
          >
            <Bookmark size={17} />
            <span>المفضلة وسجل القراءة</span>
          </Link>

          <Link
            to="/admin/images"
            onClick={closeOnMobile}
            className={`sidebar-home-link ${location.pathname === '/admin/images' ? 'active' : ''}`}
          >
            <ImageIcon size={17} />
            <span>إدارة الصور</span>
          </Link>

          {grouped.length === 0 ? (
            <div className="center-state" style={{ padding: '28px 12px', fontSize: '0.84rem' }}>
              <Star size={24} opacity={0.45} />
              <span>{tab === 'favs' ? 'لا توجد فصول محفوظة في المفضلة بعد.' : 'لا توجد فصول مطابقة.'}</span>
            </div>
          ) : (
            grouped.map(({ part, chapters }) => {
              const isOpen = normFilter.length > 0 || tab === 'favs' || !!expandedParts[part.id];
              return (
                <div className="sidebar-part" key={part.id}>
                  <button
                    type="button"
                    className="sidebar-part-btn"
                    onClick={() => togglePart(part.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="sidebar-part-title">
                      <span className="part-dot" style={{ backgroundColor: part.color }} />
                      <span>{part.title}</span>
                    </span>
                    {isOpen ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}
                  </button>

                  {isOpen && (
                    <div className="sidebar-chapters">
                      {chapters.map((ch) => {
                        const isActive = activeSlug === ch.slug;
                        const isFav = bookmarks.includes(ch.slug);
                        const isRead = readChapters.includes(ch.slug);
                        return (
                          <Link
                            key={ch.slug}
                            to={`/chapter/${ch.slug}`}
                            onClick={closeOnMobile}
                            className={`sidebar-chapter-link ${isActive ? 'active' : ''}`}
                          >
                            <span>
                              {ch.order}. {ch.title}
                            </span>
                            <span className="sidebar-ch-icons">
                              {isFav && <Bookmark size={13} fill="#e11d48" color="#e11d48" />}
                              {isRead && <CheckCircle2 size={13} color="var(--accent)" />}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </aside>
    </>
  );
};
