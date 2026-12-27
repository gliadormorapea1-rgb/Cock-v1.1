import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bookmark, BookOpen, Menu, Moon, PanelRightClose, Search, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Header: React.FC = () => {
  const { theme, toggleTheme, bookmarks, lastPosition, sidebarOpen, toggleSidebar, setSearchOpen, readingProgress } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const isLivestock = location.pathname.startsWith('/livestock');
  const isHome = location.pathname === '/';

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

      <button type="button" className="header-search-btn" onClick={() => setSearchOpen(true)} aria-label="البحث في الموقع">
        <span className="header-search-label"><Search size={17}/><span className="header-search-text">ابحث في الموقع...</span></span>
        <span className="kbd-hint">Ctrl K</span>
      </button>

      <div className="header-left">
        {lastPosition && !isLivestock && (
          <button type="button" className="resume-pill"
            onClick={() => navigate(`/chapter/${lastPosition.slug}?resume=1`, {state:{resumeScrollY:lastPosition.scrollY}})}
            title={`استئناف القراءة: ${lastPosition.title}`}>
            <BookOpen size={16}/><span className="resume-pill-text">متابعة القراءة</span>
          </button>
        )}
        <Link to="/favorites" className="icon-btn bordered" aria-label="المفضلة" title="المفضلة وسجل القراءة">
          <Bookmark size={18}/>{bookmarks.length > 0 && <span className="badge-count">{bookmarks.length}</span>}
        </Link>
        <button type="button" className="icon-btn bordered" onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
          title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}>
          {theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}
        </button>
      </div>
    </header>
    <div className="reading-progress-track" aria-hidden="true">
      <div className="reading-progress-bar" style={{width:`${readingProgress}%`}}/>
    </div>
  </>;
};
