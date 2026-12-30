import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Bookmark, BookOpenText, CheckCircle2, ChevronDown, ChevronLeft, FileText,
  Home, Search, Star, Image as ImageIcon, ShieldCheck, Stethoscope,
  BrainCircuit, MessageCircle, Sparkles, Wheat, Beef, Bird, Activity, Database,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizeArabic } from '../utils/arabic';

export const Sidebar: React.FC = () => {
  const { manifest, bookmarks, readChapters, sidebarOpen, setSidebarOpen } = useApp();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isLivestock = location.pathname.startsWith('/livestock');
  const isPoultry = !isHome && !isLivestock;
  const { slug: activeSlug } = useParams<{ slug?: string }>();
  const [tab, setTab] = useState<'all' | 'favs'>('all');
  const [filterText, setFilterText] = useState('');
  const [expandedParts, setExpandedParts] = useState<Record<string, boolean>>({});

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
    return manifest.parts.map((part) => {
      const chapters = manifest.chapters.filter((ch) => {
        if (ch.partId !== part.id) return false;
        if (tab === 'favs' && !bookmarks.includes(ch.slug)) return false;
        if (!normFilter) return true;
        return normalizeArabic(`${ch.title} ${ch.titleEn}`).includes(normFilter);
      });
      return { part, chapters };
    }).filter((group) => group.chapters.length > 0);
  }, [manifest, tab, bookmarks, normFilter]);

  const togglePart = (partId: string) => setExpandedParts((prev) => ({ ...prev, [partId]: !prev[partId] }));
  const closeOnMobile = () => { if (window.innerWidth <= 960) setSidebarOpen(false); };
  const active = (path: string) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path + '/'));
  const navClass = (path: string) => `sidebar-home-link ${active(path) ? 'active' : ''}`;
  const isLivestockLibrary =
    location.pathname === '/livestock/library' ||
    (location.pathname === '/livestock' && new URLSearchParams(location.search).get('tab') === 'library');
  const isLivestockMain = location.pathname === '/livestock' && !isLivestockLibrary;

  return <>
    <div className={`sidebar-backdrop ${sidebarOpen ? 'visible' : ''}`} onClick={() => setSidebarOpen(false)} aria-hidden="true" />
    <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`} aria-label="القائمة الرئيسية">
      {isPoultry && <div className="sidebar-top">
        <div className="sidebar-tabs" role="tablist" aria-label="عرض فصول الموسوعة">
          <button type="button" role="tab" aria-selected={tab === 'all'} className={`sidebar-tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>كل الفصول</button>
          <button type="button" role="tab" aria-selected={tab === 'favs'} className={`sidebar-tab ${tab === 'favs' ? 'active' : ''}`} onClick={() => setTab('favs')}>المفضلة ({bookmarks.length})</button>
        </div>
        <div className="sidebar-filter-wrap">
          <Search size={15} />
          <input type="search" className="sidebar-filter-input" placeholder="ابحث داخل فصول الدواجن..." value={filterText} onChange={(e) => setFilterText(e.target.value)} />
        </div>
      </div>}
      <nav className="sidebar-scroll">
        {isHome && (
          <div className="site-nav-group">
            <div className="site-nav-group-title">اختر المجال</div>
            <Link to="/" onClick={closeOnMobile} className={navClass('/')}><Home size={17}/><span>الرئيسية واختيار المجال</span></Link>
            <Link to="/poultry" onClick={closeOnMobile} className={navClass('/poultry')}><Bird size={17}/><span>قسم الدواجن</span></Link>
            <Link to="/livestock" onClick={closeOnMobile} className={navClass('/livestock')}><Beef size={17}/><span>قسم الإنتاج الحيواني</span></Link>
          </div>
        )}

        {isPoultry && <>
          <div className="site-nav-group">
            <div className="site-nav-group-title">قسم الدواجن</div>
            <Link to="/poultry" onClick={closeOnMobile} className={navClass('/poultry')}><Bird size={17}/><span>رئيسية الدواجن</span></Link>
            <Link to="/poultry/diseases" onClick={closeOnMobile} className={navClass('/poultry/diseases')}><Stethoscope size={17}/><span>أطلس أمراض وصور للإنتاج الداجني</span></Link>
            <Link to="/image-database" onClick={closeOnMobile} className={navClass('/image-database')}><Database size={17}/><span>قاعدة بيانات الصور المرضية</span></Link>
            <Link to="/admin/image-database" onClick={closeOnMobile} className={navClass('/admin/image-database')}><ShieldCheck size={17}/><span>إدارة الصور وتصدير AI</span></Link>
          </div>
          <div className="site-nav-group">
            <div className="site-nav-group-title">إدارة وصحة الدواجن</div>
            <Link to="/diagnosis" onClick={closeOnMobile} className={navClass('/diagnosis')}><Stethoscope size={17}/><span>التشخيص التفريقي</span></Link>
            <Link to="/programs" onClick={closeOnMobile} className={navClass('/programs')}><ShieldCheck size={17}/><span>التحصين والتطهير والطوارئ</span></Link>
            <Link to="/feed-formulation" onClick={closeOnMobile} className={navClass('/feed-formulation')}><Wheat size={17}/><span>التغذية وتركيب العلائق</span></Link>
          </div>
          <div className="site-nav-group">
            <div className="site-nav-group-title">الأدوات الذكية</div>
            <Link to="/smart" onClick={closeOnMobile} className={navClass('/smart')}><BrainCircuit size={17}/><span>القسم الذكي وتحليل الحالات</span></Link>
            <Link to="/assistant" onClick={closeOnMobile} className={navClass('/assistant')}><MessageCircle size={17}/><span>المساعد الذكي</span></Link>
            <Link to="/studio" onClick={closeOnMobile} className={navClass('/studio')}><Sparkles size={17}/><span>استوديو المحتوى التعليمي</span></Link>
          </div>
          <div className="site-nav-group">
            <div className="site-nav-group-title">فهرس الموسوعة</div>
            {grouped.length === 0 ? <div className="center-state" style={{padding:'18px 10px',fontSize:'.82rem'}}><Star size={21} opacity={.45}/><span>{tab === 'favs' ? 'لا توجد فصول في المفضلة.' : 'لا توجد فصول مطابقة.'}</span></div> :
              grouped.map(({part,chapters}) => {
                const isOpen = normFilter.length > 0 || tab === 'favs' || !!expandedParts[part.id];
                return <div className="sidebar-part" key={part.id}>
                  <button type="button" className="sidebar-part-btn" onClick={() => togglePart(part.id)} aria-expanded={isOpen}>
                    <span className="sidebar-part-title"><span className="part-dot" style={{backgroundColor:part.color}}/><span>{part.title}</span></span>
                    {isOpen ? <ChevronDown size={16}/> : <ChevronLeft size={16}/>}
                  </button>
                  {isOpen && <div className="sidebar-chapters">
                    {chapters.map((ch) => {
                      const isActive = activeSlug === ch.slug;
                      const isFav = bookmarks.includes(ch.slug);
                      const isRead = readChapters.includes(ch.slug);
                      return <Link key={ch.slug} to={`/chapter/${ch.slug}`} onClick={closeOnMobile} className={`sidebar-chapter-link ${isActive ? 'active' : ''}`}>
                        <span>{ch.order}. {ch.title}</span>
                        <span className="sidebar-ch-icons">{isFav && <Bookmark size={13} fill="#e11d48" color="#e11d48"/>}{isRead && <CheckCircle2 size={13} color="var(--accent)"/>}</span>
                      </Link>;
                    })}
                  </div>}
                </div>;
              })}
          </div>
          <div className="site-nav-group">
            <div className="site-nav-group-title">مكتبة الدواجن والحساب</div>
            <Link to="/search" onClick={closeOnMobile} className={navClass('/search')}><Search size={17}/><span>البحث الشامل</span></Link>
            <Link to="/archive" onClick={closeOnMobile} className={navClass('/archive')}><BookOpenText size={17}/><span>الأرشيف العلمي</span></Link>
            <Link to="/library" onClick={closeOnMobile} className={navClass('/library')}><FileText size={17}/><span>مكتبة مراجع الدواجن PDF</span></Link>
            <Link to="/favorites" onClick={closeOnMobile} className={navClass('/favorites')}><Bookmark size={17}/><span>المفضلة وسجل القراءة</span></Link>
            <Link to="/admin/images" onClick={closeOnMobile} className={navClass('/admin/images')}><ImageIcon size={17}/><span>إدارة الصور</span></Link>
            <Link to="/admin/scientific-updates" onClick={closeOnMobile} className={navClass('/admin/scientific-updates')}><Database size={17}/><span>مركز التحديثات العلمية</span></Link>
          </div>
          <div className="site-nav-group">
            <Link to="/" onClick={closeOnMobile} className="sidebar-home-link"><Home size={17}/><span>تبديل المجال</span></Link>
          </div>
        </>}

        {isLivestock && <>
          <div className="site-nav-group">
            <div className="site-nav-group-title">قسم الإنتاج الحيواني</div>
            <Link to="/livestock" onClick={closeOnMobile} className={`sidebar-home-link ${isLivestockMain ? 'active' : ''}`}><Beef size={17}/><span>لوحة الإنتاج الحيواني</span></Link>
            <Link to="/livestock/diseases" onClick={closeOnMobile} className={navClass('/livestock/diseases')}><Stethoscope size={17}/><span>أطلس أمراض وصور للإنتاج الحيواني</span></Link>
            <Link to="/image-database" onClick={closeOnMobile} className={navClass('/image-database')}><Database size={17}/><span>قاعدة بيانات الصور المرضية</span></Link>
            <Link to="/admin/image-database" onClick={closeOnMobile} className={navClass('/admin/image-database')}><ShieldCheck size={17}/><span>إدارة الصور وتصدير AI</span></Link>
            <Link to="/livestock?tab=library" onClick={closeOnMobile} className={`sidebar-home-link ${isLivestockLibrary ? 'active' : ''}`}><FileText size={17}/><span>مكتبة ملفات الإنتاج الحيواني PDF</span></Link>
            <Link to="/livestock/archive" onClick={closeOnMobile} className={navClass('/livestock/archive')}><BookOpenText size={17}/><span>أرشيف التفريغ والبحث</span></Link>
            <Link to="/livestock/favorites" onClick={closeOnMobile} className={navClass('/livestock/favorites')}><Bookmark size={17}/><span>مفضلة الإنتاج الحيواني</span></Link>
          </div>
          <div className="site-nav-group">
            <div className="site-nav-group-title">تنقل سريع</div>
            <div className="site-nav-note"><Activity size={16}/><span>استخدم تبويبات لوحة الإنتاج الحيواني للتنقل بين القطيع والتغذية والتناسل والصحة والإنتاج والاقتصاديات.</span></div>
          </div>
          <div className="site-nav-group">
            <Link to="/" onClick={closeOnMobile} className="sidebar-home-link"><Home size={17}/><span>تبديل المجال</span></Link>
          </div>
        </>}
      </nav>
    </aside>
  </>;
};
