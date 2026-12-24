import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  BookOpenText,
  FileText,
  Menu,
  Moon,
  PanelRightClose,
  Search,
  Sun,
  Image as ImageIcon,
  ShieldCheck,
  Stethoscope,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Header: React.FC = () => {
  const {
    theme,
    toggleTheme,
    bookmarks,
    lastPosition,
    sidebarOpen,
    toggleSidebar,
    setSearchOpen,
    readingProgress,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const isLivestock = location.pathname.startsWith('/livestock');

  return (
    <>
      <header className="app-header">
        <div className="header-right">
          <button
            type="button"
            className="icon-btn bordered"
            onClick={toggleSidebar}
            aria-label={sidebarOpen ? 'إخفاء القائمة الجانبية' : 'إظهار القائمة الجانبية'}
            title={sidebarOpen ? 'إخفاء القائمة الجانبية' : 'إظهار القائمة الجانبية'}
          >
            {sidebarOpen ? <PanelRightClose size={19} /> : <Menu size={19} />}
          </button>

          <Link to="/" className="brand-link">
            <div className="brand-logo" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                <path d="M9 10h6" />
                <path d="M12 7v6" />
              </svg>
            </div>
            <div className="brand-text">
              <span className="brand-title">منصة الإنتاج الحيواني</span>
              <span className="brand-sub">{isLivestock ? "الإنتاج الحيواني" : "الدواجن والإنتاج الحيواني"}</span>
            </div>
          </Link>
        </div>

        <button
          type="button"
          className="header-search-btn"
          onClick={() => setSearchOpen(true)}
          aria-label="البحث في الموسوعة"
        >
          <span className="header-search-label">
            <Search size={17} />
            <span className="header-search-text">ابحث عن مرض، عرض، أو لقاح...</span>
          </span>
          <span className="kbd-hint">Ctrl K</span>
        </button>

        <div className="header-left">
          {lastPosition && (
            <button
              type="button"
              className="resume-pill"
              onClick={() =>
                navigate(`/chapter/${lastPosition.slug}?resume=1`, {
                  state: { resumeScrollY: lastPosition.scrollY },
                })
              }
              title={`استئناف القراءة: ${lastPosition.title}`}
            >
              <BookOpen size={16} />
              <span className="resume-pill-text">متابعة القراءة</span>
            </button>
          )}

          <Link
            to={isLivestock ? "/livestock" : "/assistant"}
            aria-label={isLivestock ? "قسم الإنتاج الحيواني" : "المساعد الحواري AI"}
            title={isLivestock ? "العودة إلى الإنتاج الحيواني" : "افتح المساعد الحواري للدواجن"}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 11px',
              borderRadius: 10,
              background: 'var(--primary)',
              color: '#fff',
              textDecoration: 'none',
              fontSize: 12,
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            <MessageCircle size={17} />
            <span>{isLivestock ? "الإنتاج الحيواني" : "اسأل المساعد AI"}</span>
          </Link>

          {!isLivestock && <>
          <Link
            to="/diagnosis"
            className="icon-btn bordered"
            aria-label="برنامج التشخيص التفريقي"
            title="برنامج التشخيص التفريقي لأمراض الدواجن"
          >
            <Stethoscope size={18} />
          </Link>

          <Link
            to="/programs"
            className="icon-btn bordered"
            aria-label="برامج التحصين والتطهير والطوارئ"
            title="برامج التحصين والتطهير والطوارئ المتكاملة"
          >
            <ShieldCheck size={18} />
          </Link>

          <Link
            to="/archive"
            className="icon-btn bordered"
            aria-label="الأرشيف المفرّغ (نصوص وصور)"
            title="الأرشيف المفرّغ القابل للبحث (نصوص وصور)"
          >
            <BookOpenText size={18} />
          </Link>

          <Link
            to="/library"
            className="icon-btn bordered"
            aria-label="مكتبة المراجع PDF"
            title="مكتبة المراجع والملفات PDF"
          >
            <FileText size={18} />
          </Link>

          <Link
            to="/admin/images"
            className="icon-btn bordered"
            aria-label="إدارة الصور"
            title="إدارة الصور"
          >
            <ImageIcon size={18} />
          </Link>

          </>}

          <Link
            to="/favorites"
            className="icon-btn bordered"
            aria-label="المفضلة"
            title="الفصول المفضلة"
          >
            <Bookmark size={18} />
            {bookmarks.length > 0 && <span className="badge-count">{bookmarks.length}</span>}
          </Link>

          <button
            type="button"
            className="icon-btn bordered"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <div className="reading-progress-track" aria-hidden="true">
        <div
          className="reading-progress-bar"
          style={{ width: `${readingProgress}%` }}
        />
      </div>
    </>
  );
};
