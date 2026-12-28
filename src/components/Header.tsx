import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bookmark, BookOpen, Coffee, Menu, Moon, PanelRightClose, Search, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ThemeMode } from '../types/encyclopedia';
import { LIVESTOCK_BOOKMARKS_EVENT, loadLivestockBookmarks } from '../utils/livestockFavorites';

const THEME_OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string; aria: string; icon: React.ReactNode }> = [
  { mode: 'light', label: 'فاتح', aria: 'الوضع الفاتح', icon: <Sun size={15} /> },
  { mode: 'dark', label: 'داكن', aria: 'الوضع الداكن', icon: <Moon size={15} /> },
  { mode: 'sepia', label: 'دافئ', aria: 'الوضع الدافئ للقراءة', icon: <Coffee size={15} /> },
];

export const Header: React.FC = () => {
  const { theme, setTheme, bookmarks, lastPosition, sidebarOpen, toggleSidebar, setSearchOpen, readingProgress } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const isLivestock = location.pathname.startsWith('/livestock');
  const isHome = location.pathname === '/';
  const [livestockCount, setLivestockCount] = useState<number>(() => loadLivestockBookmarks().length);

  useEffect(() => {
    const sync = () => setLivestockCount(loadLivestockBookmarks().length);
    window.addEventListener(LIVESTOCK_BOOKMARKS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LIVESTOCK_BOOKMARKS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const searchPlaceholder = isHome
    ? 'ابحث في الدواجن أو الإنتاج الحيواني...'
    : isLivestock
      ? 'ابحث في مراجع الإنتاج الحيواني...'
      : 'ابحث في الدواجن...';

  return <>
    <header className="app-header">
      <div className="header-right">
        <button type="button" className="icon-btn bordered" onClick={toggleSidebar}
          aria-label={sidebarOpen ? 'إخفاء القائمة الجانبية' : 'إظهار القائمة الجانبية'}
          title={sidebarOpen ? 'إخفاء القائمة الجانبية' : 'إظهار القائمة الجانبية'}>
          {sidebarOpen ? <PanelRightClose size={19}/> : <Menu size={19}/>}
        </button>
        <Link to="/" className="brand-link" aria-label="Cock - الصفحة الرئيسية">
          <div className="brand-logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
              <path d="M9 10h6"/><path d="M12 7v6"/>
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-title">Cock</span>
            <span className="brand-sub">{isHome ? 'الصحة والإدارة والإنتاج' : isLivestock ? 'قسم الإنتاج الحيواني' : 'قسم الدواجن'}</span>
          </div>
        </Link>
      </div>

      <button type="button" className="header-search-btn" onClick={() => setSearchOpen(true)} aria-label={searchPlaceholder}>
        <span className="header-search-label"><Search size={17}/><span className="header-search-text">{searchPlaceholder}</span></span>
        <span className="kbd-hint">Ctrl K</span>
      </button>

      <div className="header-left">
        {lastPosition && !isLivestock && !isHome && (
          <button type="button" className="resume-pill"
            onClick={() => navigate(`/chapter/${lastPosition.slug}?resume=1`, {state:{resumeScrollY:lastPosition.scrollY}})}
            title={`استئناف القراءة: ${lastPosition.title}`}>
            <BookOpen size={16}/><span className="resume-pill-text">متابعة القراءة</span>
          </button>
        )}
        {!isHome && (
          <Link
            to={isLivestock ? '/livestock/favorites' : '/favorites'}
            className="icon-btn bordered"
            aria-label={isLivestock ? 'مفضلة الإنتاج الحيواني' : 'المفضلة'}
            title={isLivestock ? 'مفضلة الإنتاج الحيواني' : 'المفضلة وسجل القراءة'}
          >
            <Bookmark size={18}/>
            {(isLivestock ? livestockCount : bookmarks.length) > 0 && (
              <span className="badge-count">{isLivestock ? livestockCount : bookmarks.length}</span>
            )}
          </Link>
        )}
        <div className="theme-switcher" role="group" aria-label="اختيار المظهر">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.mode}
              type="button"
              className={`theme-btn ${theme === opt.mode ? 'active' : ''}`}
              aria-pressed={theme === opt.mode}
              aria-label={opt.aria}
              title={opt.aria}
              onClick={() => setTheme(opt.mode)}
            >
              {opt.icon}
              <span className="theme-btn-label">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </header>
    <div className="reading-progress-track" aria-hidden="true">
      <div className="reading-progress-bar" style={{width:`${readingProgress}%`}}/>
    </div>
  </>;
};
